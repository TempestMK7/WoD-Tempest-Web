"""Convert the rules data from the Unity project (C#) into TypeScript.

Reads Assets/Scripts/Data/Merit.cs and Assets/Scripts/Data/SpecificAbility.cs
from the Unity project and writes src/data/generated/merits.ts and
src/data/generated/abilities.ts.

Usage:
    python scripts/convert_unity_data.py [path-to-unity-project]

The Unity project defaults to ../WoD-Tempest (a sibling folder).
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data" / "generated"


def strip_comments(text: str) -> str:
    """Remove // and /* */ comments that are outside string literals."""
    out = []
    i, n = 0, len(text)
    in_str = False
    while i < n:
        c = text[i]
        if in_str:
            out.append(c)
            if c == "\\" and i + 1 < n:
                out.append(text[i + 1])
                i += 2
                continue
            if c == '"':
                in_str = False
            i += 1
            continue
        if c == '"':
            in_str = True
            out.append(c)
            i += 1
            continue
        if text.startswith("//", i):
            j = text.find("\n", i)
            i = n if j == -1 else j
            continue
        if text.startswith("/*", i):
            j = text.find("*/", i + 2)
            i = n if j == -1 else j + 2
            continue
        out.append(c)
        i += 1
    return "".join(out)


def parse_enum(text: str, name: str) -> dict:
    m = re.search(r"public enum " + name + r"\s*\{(.*?)\}", text, re.S)
    if not m:
        raise SystemExit(f"enum {name} not found")
    body = re.sub(r"#\w+.*", "", m.group(1))
    values = {}
    for key, val in re.findall(r"(\w+)\s*=\s*(\d+)", body):
        values[key] = int(val)
    return values


def balanced(text: str, start: int, open_ch: str = "(", close_ch: str = ")") -> int:
    """Given text[start] == open_ch, return the index of the matching close."""
    depth = 0
    i = start
    in_str = False
    while i < len(text):
        c = text[i]
        if in_str:
            if c == "\\":
                i += 2
                continue
            if c == '"':
                in_str = False
        elif c == '"':
            in_str = True
        elif c in "({[":
            depth += 1
        elif c in ")}]":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    raise SystemExit("unbalanced expression")


def split_args(text: str) -> list:
    args, depth, cur, in_str, i = [], 0, [], False, 0
    while i < len(text):
        c = text[i]
        if in_str:
            cur.append(c)
            if c == "\\":
                cur.append(text[i + 1])
                i += 2
                continue
            if c == '"':
                in_str = False
        elif c == '"':
            in_str = True
            cur.append(c)
        elif c in "({[<":
            depth += 1
            cur.append(c)
        elif c in ")}]>":
            depth -= 1
            cur.append(c)
        elif c == "," and depth == 0:
            args.append("".join(cur).strip())
            cur = []
        else:
            cur.append(c)
        i += 1
    if "".join(cur).strip():
        args.append("".join(cur).strip())
    return args


C_ESCAPES = {"n": "\n", "t": "\t", '"': '"', "\\": "\\", "'": "'", "r": "\r", "0": "\0"}


def parse_string(arg: str) -> str:
    arg = arg.strip()
    if not (arg.startswith('"') and arg.endswith('"')):
        raise SystemExit(f"expected a string literal, got {arg[:60]!r}")
    body = arg[1:-1]
    out, i = [], 0
    while i < len(body):
        c = body[i]
        if c == "\\":
            out.append(C_ESCAPES.get(body[i + 1], body[i + 1]))
            i += 2
            continue
        out.append(c)
        i += 1
    return "".join(out)


def parse_bool(arg: str) -> bool:
    if arg not in ("true", "false"):
        raise SystemExit(f"expected a bool, got {arg!r}")
    return arg == "true"


def parse_dict(arg: str, prefix: str) -> dict:
    # new Dictionary<PowerEnum, int>() { [PowerEnum.BLOOD_POTENCY] = 1, ... }
    return {k: int(v) for k, v in re.findall(r"\[" + prefix + r"\.(\w+)\]\s*=\s*(-?\d+)", arg)}


def parse_list(arg: str, prefix: str) -> list:
    m = re.search(r"\{(.*)\}", arg, re.S)
    if not m:
        return []
    return re.findall(prefix + r"\.(\w+)", m.group(1))


def entries(text: str, enum_name: str, ctor: str):
    pattern = re.compile(r"\[" + enum_name + r"\.(\w+)\]\s*=\s*new\s+" + ctor + r"\s*\(")
    for m in pattern.finditer(text):
        open_idx = m.end() - 1
        close_idx = balanced(text, open_idx)
        yield m.group(1), split_args(text[open_idx + 1 : close_idx])


def convert_merits(src: Path) -> list:
    text = strip_comments(src.read_text(encoding="utf-8-sig"))
    ids = parse_enum(text, "MeritEnum")
    char_types = {
        "HUMAN": 0, "VAMPIRE": 1, "WEREWOLF": 2, "HUNTER": 3, "CHANGELING": 4, "SIN_EATER": 5,
        "MAGE": 6, "MUMMY": 7, "DEMON": 8, "PROMETHEAN": 9, "BEAST": 10,
    }
    merits = []
    seen = set()
    for key, a in entries(text, "MeritEnum", "BaseMerit"):
        if len(a) != 8:
            raise SystemExit(f"merit {key}: expected 8 args, got {len(a)}")
        ct = a[1].split(".")[-1]
        merits.append({
            "id": ids[key],
            "key": key,
            "characterType": char_types[ct],
            "header": parse_string(a[2]),
            "isFlaw": parse_bool(a[3]),
            "min": int(a[4]),
            "max": int(a[5]),
            "name": parse_string(a[6]),
            "description": parse_string(a[7]),
        })
        seen.add(key)
    missing = sorted(set(ids) - seen)
    if missing:
        print(f"warning: merits in the enum without data (skipped): {', '.join(missing)}")
    # The Unity "add merit" window lists merits in enum (numeric) order.
    merits.sort(key=lambda m: m["id"])
    return merits


def convert_abilities(src: Path) -> list:
    text = strip_comments(src.read_text(encoding="utf-8-sig"))
    ids = parse_enum(text, "SpecificAbilityEnum")
    abilities = []
    for key, a in entries(text, "SpecificAbilityEnum", "BaseSpecificAbility"):
        if len(a) != 20:
            raise SystemExit(f"ability {key}: expected 20 args, got {len(a)}")
        abilities.append({
            "id": ids[key],
            "key": key,
            "requiredPowers": parse_dict(a[1], "PowerEnum"),
            "requiredGeneral": parse_dict(a[2], "GeneralAbilityEnum"),
            "header": parse_string(a[3]),
            "min": int(a[4]),
            "max": int(a[5]),
            "name": parse_string(a[6]),
            "description": parse_string(a[7]),
            "requiresPurchase": parse_bool(a[8]),
            "activatable": parse_bool(a[9]),
            "healthCost": int(a[10]),
            "willCost": int(a[11]),
            "resourceCosts": parse_dict(a[12], "ResourceEnum"),
            "rollable": parse_bool(a[13]),
            "rolledPowers": parse_list(a[14], "PowerEnum"),
            "rolledGeneral": parse_list(a[15], "GeneralAbilityEnum"),
            "rolledAttributes": parse_list(a[16], "AttributeEnum"),
            "rolledSkills": parse_list(a[17], "SkillEnum"),
            "difficulty": int(a[18]),
            "opposed": parse_string(a[19]),
        })
    return abilities


HEADER = "// Generated by scripts/convert_unity_data.py from the Unity project. Do not edit by hand.\n"


def write_ts(path: Path, type_import: str, type_name: str, const: str, data: list) -> None:
    body = json.dumps(data, indent=2, ensure_ascii=False)
    path.write_text(
        HEADER + f"import type {{ {type_name} }} from '{type_import}';\n\n"
        f"export const {const}: {type_name}[] = {body};\n",
        encoding="utf-8",
        newline="\n",
    )


def main() -> None:
    unity = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "WoD-Tempest"
    data_dir = unity / "Assets" / "Scripts" / "Data"
    OUT.mkdir(parents=True, exist_ok=True)
    merits = convert_merits(data_dir / "Merit.cs")
    abilities = convert_abilities(data_dir / "SpecificAbility.cs")
    write_ts(OUT / "merits.ts", "../types", "BaseMerit", "MERITS", merits)
    write_ts(OUT / "abilities.ts", "../types", "BaseSpecificAbility", "SPECIFIC_ABILITIES", abilities)
    print(f"merits: {len(merits)}, abilities: {len(abilities)}")


if __name__ == "__main__":
    main()
