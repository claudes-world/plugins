# Final review gate

Use the bundled [super-swarm workflow](../../super-swarm/SKILL.md) and its dispatch
reference for the current lineup, specialist step, CI reporting, file-pointer
dispatch, time bounds, optional architecture variant and synthesis. Do not keep a
second executable lineup here.

## Triage gate

Review findings are suspicions, not mandates. Verify each claimed defect against
current source and approved intent. Classify it as MUST FIX, SHOULD FIX, DEFER or
SKIP, explaining why. Reviewers may propose new features; record those separately
for the operator and do not silently expand the fix round. Restore a broken
previously shipped security guarantee as a defect rather than a new feature.

Prefer the smallest useful solution to an observed bug, security issue or data-loss
risk. Do not build speculative machinery to prevent hypothetical agent mistakes.
After meaningful fixes, rerun the selected reviewers against the changed head.
A missing or empty output is a failed dispatch and cannot certify a clean gate.
