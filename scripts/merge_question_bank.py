from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHUNKS_DIR = ROOT / "scripts" / "chunks"
OUT_FILE = ROOT / "public" / "data" / "question-bank.json"


def main() -> None:
    chapters = json.loads((CHUNKS_DIR / "chapters.json").read_text(encoding="utf-8"))
    raw_questions = json.loads((CHUNKS_DIR / "raw_150.json").read_text(encoding="utf-8"))
    chapter_map = {c["id"]: c for c in chapters}

    annotations: dict[str, dict] = {}
    for idx in range(1, 6):
        chunk_path = CHUNKS_DIR / f"output_chunk_{idx}.json"
        if not chunk_path.exists():
            raise FileNotFoundError(f"Missing {chunk_path}")
        items = json.loads(chunk_path.read_text(encoding="utf-8"))
        if not isinstance(items, list) or len(items) != 30:
            raise RuntimeError(f"{chunk_path.name} expected 30 items, got {len(items)}")
        for item in items:
            qid = item["id"]
            if qid in annotations:
                raise RuntimeError(f"Duplicate annotation for {qid}")
            cid = item["chapterId"]
            if cid not in chapter_map:
                raise RuntimeError(f"Invalid chapterId {cid} for {qid}")
            exp = item["explanation"]
            summary = (exp.get("summary") or "").strip()
            opts = exp.get("options") or {}
            if not summary:
                raise RuntimeError(f"Empty summary for {qid}")
            for k in ("A", "B", "C", "D"):
                if not (opts.get(k) or "").strip():
                    raise RuntimeError(f"Empty option {k} explanation for {qid}")
            annotations[qid] = {
                "chapterId": cid,
                "explanation": {
                    "summary": summary,
                    "options": {k: opts[k].strip() for k in ("A", "B", "C", "D")},
                },
            }

    if len(annotations) != len(raw_questions):
        raise RuntimeError(
            f"Annotation count {len(annotations)} != question count {len(raw_questions)}"
        )

    chapter_counts: dict[int, int] = {c["id"]: 0 for c in chapters}
    merged_questions = []
    for q in raw_questions:
        qid = q["id"]
        if qid not in annotations:
            raise RuntimeError(f"Missing annotation for {qid}")
        ann = annotations[qid]
        cid = ann["chapterId"]
        chapter_counts[cid] += 1
        merged_questions.append(
            {
                **q,
                "chapterId": cid,
                "chapterTitle": chapter_map[cid]["title"],
                "explanation": ann["explanation"],
            }
        )

    enriched_chapters = [
        {**c, "questionCount": chapter_counts[c["id"]]} for c in chapters
    ]

    bank = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "courseTitle": "遗传学及实验",
        "sourceTitle": "遗传学及实验_选择题练习卷_170题_含答案.md",
        "rawTotalQuestions": 170,
        "totalQuestions": len(merged_questions),
        "singleCount": sum(1 for q in merged_questions if q["type"] == "single"),
        "multipleCount": sum(1 for q in merged_questions if q["type"] == "multiple"),
        "chapters": enriched_chapters,
        "questions": merged_questions,
    }

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(bank, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Merged {bank['totalQuestions']} questions into {OUT_FILE}")
    for c in enriched_chapters:
        print(f"  Ch {c['id']:02d} {c['title']}: {c['questionCount']} 题")


if __name__ == "__main__":
    main()
