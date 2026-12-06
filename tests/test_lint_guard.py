"""Regression guard: the configured Next.js lint gate must remain executable."""

import subprocess
import unittest


class LintGuardTests(unittest.TestCase):
    def test_next_lint_passes(self):
        result = subprocess.run(["npm", "run", "lint"], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
