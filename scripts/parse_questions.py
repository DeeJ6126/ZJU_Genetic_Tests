from __future__ import annotations

import json
import re
from pathlib import Path

SRC_MD = Path(r"E:\Study\26-27\遗传学\遗传学及实验_选择题练习卷_170题_含答案.md")
ROOT = Path(__file__).resolve().parent.parent
CHUNKS_DIR = ROOT / "scripts" / "chunks"

CHAPTERS = [
    {"id": 1, "title": "绪论和孟德尔定律", "shortTitle": "绪论与孟德尔定律"},
    {"id": 2, "title": "孟德尔定律的拓展", "shortTitle": "孟德尔定律拓展"},
    {"id": 3, "title": "连锁互换规律（上）", "shortTitle": "连锁互换（真核作图）"},
    {"id": 4, "title": "连锁互换规律（下）", "shortTitle": "连锁互换（分裂与微生物）"},
    {"id": 5, "title": "遗传的细胞和分子基础", "shortTitle": "细胞与分子基础"},
    {"id": 6, "title": "细胞质和遗传", "shortTitle": "细胞质遗传"},
    {"id": 7, "title": "染色体畸变", "shortTitle": "染色体畸变"},
    {"id": 8, "title": "基因突变", "shortTitle": "基因突变"},
    {"id": 9, "title": "重组的机制和DNA损伤修复", "shortTitle": "重组与DNA修复"},
    {"id": 10, "title": "数量遗传学", "shortTitle": "数量遗传学"},
    {"id": 11, "title": "基因组学", "shortTitle": "基因组学"},
    {"id": 12, "title": "遗传分析策略", "shortTitle": "遗传分析策略"},
    {"id": 13, "title": "发育遗传学", "shortTitle": "发育遗传学"},
    {"id": 14, "title": "表观遗传学", "shortTitle": "表观遗传学"},
    {"id": 15, "title": "群体和进化遗传", "shortTitle": "群体与进化遗传"},
]


def main() -> None:
    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
    text = SRC_MD.read_text(encoding="utf-8")

    pattern = re.compile(
        r"\*\*(\d+)\.\*\*\s*(.*?)\n(.*?)\*\*答案：([A-D\s]+?)\*\*", re.S
    )
    matches = pattern.findall(text)
    if len(matches) != 170:
        raise RuntimeError(f"Expected 170 questions, parsed {len(matches)}")

    by_key: dict[str, dict] = {}
    unique_qs: list[dict] = []

    for num_str, raw_stem, raw_opts, raw_ans in matches:
        num = int(num_str)
        is_multi = ("（多选" in raw_stem) or raw_stem.startswith("【多选】")
        stem = raw_stem.strip()
        stem = re.sub(r"^【多选】\s*", "", stem)
        stem = re.sub(r"（(?:单选|多选)，[0-9.]+ 分）\s*$", "", stem).strip()

        options: list[dict[str, str]] = []
        for line in raw_opts.strip().splitlines():
            m = re.match(r"^([A-D])\.\s*(.*)$", line.strip())
            if m:
                k, v = m.group(1), m.group(2).strip()
                if k == "D" and v == "D以上皆有可能":
                    v = "以上皆有可能"
                options.append({"key": k, "text": v})

        if len(options) != 4:
            raise RuntimeError(f"Q{num} has {len(options)} options")

        ans_keys = [k for k in raw_ans.strip().split() if k in ("A", "B", "C", "D")]
        if is_multi and len(ans_keys) < 2:
            raise RuntimeError(f"Multi Q{num} has <2 answers: {ans_keys}")
        if not is_multi and len(ans_keys) != 1:
            raise RuntimeError(f"Single Q{num} has !=1 answer: {ans_keys}")

        dedupe_key = (
            re.sub(r"\s+", "", stem)
            + "||"
            + "||".join(o["text"] for o in options)
        )
        if dedupe_key in by_key:
            existing = by_key[dedupe_key]
            if existing["answerKeys"] != ans_keys:
                raise RuntimeError(
                    f"Duplicate answer mismatch Q{num} vs Q{existing['originalNumber']}"
                )
            existing["duplicateNumbers"].append(num)
            continue

        record = {
            "id": f"q-{num:03d}",
            "originalNumber": num,
            "duplicateNumbers": [],
            "type": "multiple" if is_multi else "single",
            "score": 1.5 if is_multi else 0.5,
            "prompt": stem,
            "options": options,
            "answerKeys": ans_keys,
        }
        by_key[dedupe_key] = record
        unique_qs.append(record)

    if len(unique_qs) != 150:
        raise RuntimeError(f"Expected 150 unique questions, got {len(unique_qs)}")

    (CHUNKS_DIR / "chapters.json").write_text(
        json.dumps(CHAPTERS, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (CHUNKS_DIR / "raw_150.json").write_text(
        json.dumps(unique_qs, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    chunk_size = 30
    for i in range(5):
        chunk = unique_qs[i * chunk_size : (i + 1) * chunk_size]
        p = CHUNKS_DIR / f"input_chunk_{i + 1}.json"
        p.write_text(json.dumps(chunk, ensure_ascii=False, indent=2), encoding="utf-8")
        print(
            f"Wrote {p.name}: {len(chunk)} items ({chunk[0]['id']}..{chunk[-1]['id']})"
        )

    single_cnt = sum(1 for q in unique_qs if q["type"] == "single")
    multi_cnt = sum(1 for q in unique_qs if q["type"] == "multiple")
    print(f"Total unique: {len(unique_qs)} ({single_cnt} single, {multi_cnt} multiple)")


if __name__ == "__main__":
    main()
