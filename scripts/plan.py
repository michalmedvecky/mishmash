"""Validate the seed plan offline. Use --apply once to create missing GitHub issues."""
import argparse
import json
from pathlib import Path
import subprocess

REPO = "michalmedvecky/mishmash"
VERSIONS = "v0.2 v0.3 v0.4 v0.5 v0.6 v0.7 v1.0".split()


def api(path, payload=None):
    cmd = ["gh", "api", "--hostname", "github.com", f"repos/{REPO}/{path}"]
    if payload is None:
        cmd.extend(["--paginate", "--slurp"])
    else:
        cmd.extend(["--method", "POST", "--input", "-"])
    result = subprocess.run(cmd, check=True, text=True, capture_output=False,
                            stdout=subprocess.PIPE, input=json.dumps(payload) if payload else None)
    data = json.loads(result.stdout)
    return data if payload else [item for page in data for item in page]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    rows = json.loads(Path(__file__).with_name("plan.json").read_text())
    seen = set()
    for mid, key, role, title, deps, area, goal, test in rows:
        if (key in seen or not set(deps) <= seen or mid not in range(1, 8)
                or not all([role, title, area, goal, test])):
            raise SystemExit(f"Invalid task {key}")
        seen.add(key)
    if {r[0] for r in rows} != set(range(1, 8)):
        raise SystemExit("Missing milestone")
    if not args.apply:
        for mid, key, role, title, deps, *_ in rows:
            print(VERSIONS[mid-1], key, role, title, deps)
        return
    milestones = {m["number"]: m["title"] for m in api("milestones?state=all&per_page=100")}
    for i, version in enumerate(VERSIONS, 1):
        if not milestones.get(i, "").startswith(version + " "):
            raise SystemExit(f"Check milestone {i}")
    issues = [i for i in api("issues?state=all&per_page=100") if "pull_request" not in i]
    ids = {}
    for mid, key, role, title, deps, area, goal, test in rows:
        marker = f"<!-- oria-plan:{key} -->"
        heading = f"[{role}] {title}"
        matches = [i for i in issues if marker in (i.get("body") or "") or i["title"] == heading]
        if len(matches) > 1:
            raise SystemExit(f"Duplicate {key}")
        if matches:
            item = matches[0]
        else:
            refs = ", ".join(f"#{ids[d]}" for d in deps) or "bez závislostí"
            body = (f"{marker}\n## Zadání\n\n{goal}\n\n**Oblast** · {area}\n\n"
                    f"**Závislosti** · {refs}\n\n## Kritéria přijetí\n\n"
                    f"- [ ] {goal}\n- [ ] {test}\n\n"
                    "Postupuj podle AGENTS.md. V PR uveď číslo issue, výsledky a omezení.")
            item = api("issues", {"title": heading, "body": body, "milestone": mid})
        if (item.get("milestone") or {}).get("number") != mid:
            raise SystemExit(f"Check milestone for {key}")
        ids[key] = item["number"]
        print(key, item["html_url"], flush=True)


if __name__ == "__main__":
    main()
