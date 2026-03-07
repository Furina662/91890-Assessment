import json
import statistics
from pathlib import Path


# Calculate the pie chart for each subject
def build_pie_statistics(credit_by_grade: dict) -> tuple[int, list[dict], list[dict]]:
    grade_order = ["E", "M", "A", "NA"]
    grade_labels = {
        "E": "Excellence",
        "M": "Merit",
        "A": "Achieved",
        "NA": "Not Achieved",
    }
    total_credits = sum(int(credit_by_grade.get(key, 0)) for key in grade_order)
    grade_breakdown = []
    pie_segments = []
    running_percent = 0.0

    for grade_key in grade_order:
        value = int(credit_by_grade.get(grade_key, 0))
        percent = (value / total_credits * 100) if total_credits > 0 else 0.0

        grade_breakdown.append(
            {
                "key": grade_key,
                "label": grade_labels[grade_key],
                "value": value,
                "percent": round(percent, 1),
            }
        )

        if value > 0 and total_credits > 0:
            start_percent = running_percent
            running_percent += percent
            pie_segments.append(
                {
                    "key": grade_key,
                    "startPercent": round(start_percent, 2),
                    "endPercent": round(running_percent, 2),
                }
            )

    return total_credits, grade_breakdown, pie_segments


# add pie chart data to each subject in the batch result
def build_batch_chart_statistics(batch_result: dict) -> dict:
    summary = batch_result.get("summary", {})
    max_rank_score_per_subject = int(summary.get("maxRankScorePerSubject") or 0)

    for item in batch_result.get("results", []):
        credit_by_grade = item.get("creditByGrade", {})
        total_credits, grade_breakdown, pie_segments = build_pie_statistics(credit_by_grade)

        rank_score = int(item.get("rankScore") or 0)
        rank_score_percent = 0.0
        if max_rank_score_per_subject > 0:
            rank_score_percent = round((rank_score / max_rank_score_per_subject) * 100, 1)

        item["totalCredits"] = total_credits
        item["gradeBreakdown"] = grade_breakdown
        item["pieSegments"] = pie_segments
        item["rankScorePercent"] = rank_score_percent

    return batch_result


# load subject data from json file
def load_subject_data(json_path: Path) -> dict:
    with json_path.open("r", encoding="utf-8") as file:
        data = json.load(file)
    return data.get("ncea_level_3_standards", {})


# calculate overall statistics across all subjects
def build_statistics(subjects: dict) -> dict:
    total_subjects = len(subjects)
    total_standards = 0
    total_credits = 0
    total_internal_credits = 0
    total_external_credits = 0

    subject_details = []
    credits_per_subject = []
    standards_per_subject = []

    for subject_name, subject_info in subjects.items():
        standards = subject_info.get("standards", [])
        subject_standard_count = len(standards)
        subject_credit_sum = 0
        subject_internal_credits = 0
        subject_external_credits = 0

        for standard in standards:
            credits = int(standard.get("Credits") or 0)
            exam_type = (standard.get("Internal-or-External") or "").strip().lower()

            subject_credit_sum += credits
            total_credits += credits
            total_standards += 1

            if exam_type == "internal":
                subject_internal_credits += credits
                total_internal_credits += credits
            elif exam_type == "external":
                subject_external_credits += credits
                total_external_credits += credits

        subject_details.append(
            {
                "subject": subject_name,
                "standards": subject_standard_count,
                "credits": subject_credit_sum,
                "internal_credits": subject_internal_credits,
                "external_credits": subject_external_credits,
            }
        )
        credits_per_subject.append(subject_credit_sum)
        standards_per_subject.append(subject_standard_count)

    subject_details.sort(key=lambda item: item["credits"], reverse=True)

    if credits_per_subject:
        credit_mean = statistics.mean(credits_per_subject)
        credit_median = statistics.median(credits_per_subject)
        credit_mode = statistics.multimode(credits_per_subject)
        credit_std_dev = statistics.pstdev(credits_per_subject)
    else:
        credit_mean = 0
        credit_median = 0
        credit_mode = []
        credit_std_dev = 0

    if standards_per_subject:
        standard_mean = statistics.mean(standards_per_subject)
        standard_median = statistics.median(standards_per_subject)
    else:
        standard_mean = 0
        standard_median = 0

    return {
        "total_subjects": total_subjects,
        "total_standards": total_standards,
        "total_credits": total_credits,
        "total_internal_credits": total_internal_credits,
        "total_external_credits": total_external_credits,
        "credit_mean": credit_mean,
        "credit_median": credit_median,
        "credit_mode": credit_mode,
        "credit_std_dev": credit_std_dev,
        "standard_mean": standard_mean,
        "standard_median": standard_median,
        "subject_details": subject_details,
    }


# entry point: load json and return statistics
def build_project_statistics(project_root: Path) -> dict:
    json_path = project_root / "json" / "subject.json"
    subjects = load_subject_data(json_path)
    return build_statistics(subjects)
