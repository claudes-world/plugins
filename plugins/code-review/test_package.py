"""Portable installed-package checks; run with python3 test_package.py."""
import json
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parent
SKILLS = {"code-review", "super-swarm", "inline-threads", "compare-branches", "merge-pr"}
AGENTS = {"code-review-codex", "constraint-review-codex", "super-swarm-orchestrator", "pr-round-fix"}
BANNER = "Use local tools and existing user-authorized subscriptions."


class InstalledPackageTests(unittest.TestCase):
    def test_exact_entrypoints_and_neutral_banner(self):
        self.assertEqual({p.name for p in (ROOT / "skills").iterdir()}, SKILLS)
        self.assertEqual({p.stem for p in (ROOT / "agents").glob("*.md")}, AGENTS)
        entries = list((ROOT / "skills").glob("*/SKILL.md")) + list((ROOT / "agents").glob("*.md"))
        for path in entries:
            with self.subTest(path=path.relative_to(ROOT)):
                text = path.read_text()
                self.assertTrue(text.startswith("---\n"))
                frontmatter = text.split("---", 2)[1]
                self.assertRegex(frontmatter, r"(?m)^name: .+")
                self.assertRegex(frontmatter, r"(?m)^description: .+")
                description = next(line.split(": ", 1)[1] for line in frontmatter.splitlines()
                                   if line.startswith("description: "))
                if description.startswith('"'):
                    self.assertIsInstance(json.loads(description), str)
                self.assertIn(BANNER, text)

    def test_no_host_paths_private_identity_or_ruling_provenance(self):
        patterns = [r"/" + r"home/", r"~" + r"/", r"/" + r"srv/",
                    r"\b(?:" + "li" + "am|world" + "os|com" + "poser|do" + "jo|f" + "ps|fa" + "ble)\b",
                    r"\b(?:la" + "ne|la" + "nes)\b", r"\b20\d\d-\d\d-\d\d\b", r"\bmsg\s*\d+", r"claude" + "-do", r"omni" + "pass-world"]
        for path in ROOT.rglob("*"):
            if not path.is_file() or path == Path(__file__).resolve() or "__pycache__" in path.parts:
                continue
            with self.subTest(path=path.relative_to(ROOT)):
                text = path.read_text()
                for pattern in patterns:
                    self.assertNotRegex(text.lower(), pattern)
                if path.name not in {"LICENSE", "THIRD_PARTY_NOTICES.md"}:
                    self.assertNotRegex(text, r"[A-Za-z0-9_.+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")

    def test_local_markdown_references_are_closed(self):
        for path in ROOT.rglob("*.md"):
            for ref in re.findall(r"\[[^\]]*\]\(([^)]+)\)", path.read_text()):
                if "://" in ref or ref.startswith("#"):
                    continue
                target = (path.parent / ref.split("#")[0]).resolve()
                with self.subTest(path=path.relative_to(ROOT), ref=ref):
                    self.assertTrue(target.is_relative_to(ROOT))
                    self.assertTrue(target.exists())

    def test_manifests_license_and_provider_contract(self):
        claude = json.loads((ROOT / ".claude-plugin/plugin.json").read_text())
        codex = json.loads((ROOT / ".codex-plugin/plugin.json").read_text())
        self.assertEqual(claude["name"], "code-review")
        self.assertEqual((claude["name"], claude["version"]), (codex["name"], codex["version"]))
        self.assertEqual(codex["skills"], "./skills/")
        self.assertEqual(claude["license"], "MIT")
        self.assertIn("MIT License", (ROOT / "LICENSE").read_text())
        self.assertTrue((ROOT / "THIRD_PARTY_NOTICES.md").read_text())
        self.assertEqual(json.loads((ROOT / "providers.json").read_text())["required_paid_services"], [])


if __name__ == "__main__":
    unittest.main()
