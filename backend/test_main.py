import unittest
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

import main


class ReadinessEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app)
        self.payload = {
            "github_url": "https://github.com/sam-student",
            "interests": "web development, artificial intelligence",
            "skills": "Python, React",
        }

    @staticmethod
    def github_response(data):
        response = Mock()
        response.status_code = 200
        response.headers = {}
        response.json.return_value = data
        return response

    @patch("main.requests.get")
    def test_scores_profile_against_public_repositories(self, github_get):
        github_get.side_effect = [
            self.github_response(
                {"login": "sam-student", "public_repos": 3}
            ),
            self.github_response(
                [
                    {
                        "name": "react-portfolio",
                        "description": "Web development portfolio",
                        "language": "JavaScript",
                        "topics": ["web"],
                    },
                    {
                        "name": "python-ai-lab",
                        "description": "Artificial intelligence experiments",
                        "language": "Python",
                        "topics": ["ai"],
                    },
                ]
            ),
        ]

        response = self.client.post("/api/readiness", json=self.payload)

        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["github_username"], "sam-student")
        self.assertEqual(result["score"], 90)
        self.assertEqual(result["level"], "Strong career signals")
        self.assertEqual(result["matched_skills"], ["Python", "React"])
        self.assertEqual(
            result["matched_interests"],
            ["web development", "artificial intelligence"],
        )
        self.assertEqual(result["breakdown"], {
            "skills": 40,
            "interests": 35,
            "projects": 15,
        })
        self.assertEqual(github_get.call_count, 2)

    @patch("main.requests.get")
    def test_rejects_non_github_urls_without_fetching(self, github_get):
        response = self.client.post(
            "/api/readiness",
            json={**self.payload, "github_url": "https://example.com/sam"},
        )

        self.assertEqual(response.status_code, 422)
        github_get.assert_not_called()

    @patch("main.requests.get")
    def test_rejects_non_leetcode_urls_without_fetching(self, github_get):
        response = self.client.post(
            "/api/readiness",
            json={**self.payload, "leetcode_url": "https://example.com/u/sam"},
        )

        self.assertEqual(response.status_code, 422)
        github_get.assert_not_called()

    @patch("main.requests.get")
    def test_returns_not_found_when_github_profile_does_not_exist(self, github_get):
        response = self.github_response({"message": "Not Found"})
        response.status_code = 404
        github_get.return_value = response

        result = self.client.post("/api/readiness", json=self.payload)

        self.assertEqual(result.status_code, 404)
        self.assertEqual(result.json()["detail"], "That public GitHub profile was not found.")
        self.assertEqual(github_get.call_count, 1)

    @patch("main.requests.get")
    def test_accepts_optional_leetcode_profile(self, github_get):
        github_get.side_effect = [
            self.github_response({"login": "sam-student", "public_repos": 0}),
            self.github_response([]),
        ]

        response = self.client.post(
            "/api/readiness",
            json={**self.payload, "leetcode_url": "https://leetcode.com/u/sam_student/"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["leetcode_url"], "https://leetcode.com/u/sam_student/")


class RoadmapEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app)

    def test_uses_interests_and_github_evidence_to_personalize_roadmap(self):
        gemini_client = Mock()
        gemini_client.models.generate_content.return_value.text = "Week 1: Build a project."
        payload = {
            "target_role": "Machine learning engineer",
            "current_skills": "Python, SQL",
            "interests": "artificial intelligence",
            "github_languages": ["Python"],
            "github_matched_skills": ["Python"],
            "github_matched_interests": ["artificial intelligence"],
            "public_repositories": 4,
        }

        with patch.object(main, "client", gemini_client):
            response = self.client.post("/api/roadmap", json=payload)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["roadmap"], "Week 1: Build a project.")
        call = gemini_client.models.generate_content.call_args
        self.assertEqual(call.kwargs["model"], "gemini-3.5-flash-lite")
        self.assertIn("Career goal: Machine learning engineer", call.kwargs["contents"])
        self.assertIn("Career interests: artificial intelligence", call.kwargs["contents"])
        self.assertIn("Languages found in public GitHub repositories: Python", call.kwargs["contents"])
        self.assertIn("Public repositories: 4", call.kwargs["contents"])

    def test_returns_configuration_error_when_gemini_key_is_missing(self):
        with patch.object(main, "client", None):
            response = self.client.post(
                "/api/roadmap",
                json={"target_role": "Developer", "current_skills": "Python"},
            )

        self.assertEqual(response.status_code, 503)
        self.assertIn("GEMINI_API_KEY", response.json()["detail"])


class ChatEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app)

    def test_answers_app_question_with_profile_context(self):
        gemini_client = Mock()
        gemini_client.models.generate_content.return_value.text = (
            "Choose a career goal to start your learning roadmap."
        )
        payload = {
            "question": "How do I create a learning plan?",
            "interests": "Web Development",
            "skills": "React",
            "target_role": "Frontend developer",
            "readiness_level": "Building momentum",
        }

        with patch.object(main, "client", gemini_client):
            response = self.client.post("/api/chat", json=payload)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["answer"],
            "Choose a career goal to start your learning roadmap.",
        )
        prompt = gemini_client.models.generate_content.call_args.kwargs["contents"]
        self.assertIn(payload["question"], prompt)
        self.assertIn(payload["interests"], prompt)
        self.assertIn("Do not claim demo matches or sample opportunities are real.", prompt)

    def test_returns_configuration_error_when_chat_key_is_missing(self):
        with patch.object(main, "client", None):
            response = self.client.post(
                "/api/chat",
                json={"question": "How do I use the roadmap?"},
            )

        self.assertEqual(response.status_code, 503)
        self.assertIn("GEMINI_API_KEY", response.json()["detail"])


class PlacementEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app)

    def test_returns_profile_ready_quiz_questions(self):
        response = self.client.post(
            "/api/placement/quiz",
            json={
                "target_role": "Frontend developer",
                "skills": "React, JavaScript",
                "interests": "Web Development",
            },
        )

        self.assertEqual(response.status_code, 200)
        questions = response.json()["questions"]
        self.assertEqual(len(questions), 4)
        self.assertTrue(all(len(question["options"]) == 4 for question in questions))
        self.assertTrue(all(0 <= question["answer"] < 4 for question in questions))

    def test_returns_fallback_mock_interview_feedback_without_gemini_key(self):
        with patch.object(main, "client", None):
            response = self.client.post(
                "/api/placement/mock-interview",
                json={
                    "target_role": "Frontend developer",
                    "skills": "React",
                    "question": "Tell me about a project.",
                    "answer": "I built a dashboard and used React components.",
                },
            )

        self.assertEqual(response.status_code, 200)
        feedback = response.json()["feedback"]
        self.assertIn("Strengths:", feedback)
        self.assertIn("Gaps:", feedback)
        self.assertIn("Improvement:", feedback)


if __name__ == "__main__":
    unittest.main()
