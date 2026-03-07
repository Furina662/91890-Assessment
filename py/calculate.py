grade_points = {
    "Achieved": 2,
    "Merit": 3,
    "Excellence": 4,
}
max_credits_per_subject = 24
max_rank_score_per_subject = max_credits_per_subject * grade_points["Excellence"]


def count_total_credits(grade_data):
    attempted_count = 0
    total_e_credits = 0
    total_m_credits = 0
    total_a_credits = 0
    total_na_credits = 0

    for entry in grade_data:
        grade = entry.get("grade")
        credits = int(entry.get("credits") or 0)

        if grade:
            attempted_count += 1

        if credits <= 0:
            continue

        if grade == "Excellence":
            total_e_credits += credits
        elif grade == "Merit":
            total_m_credits += credits
        elif grade == "Achieved":
            total_a_credits += credits
        elif grade == "Not Achieved":
            total_na_credits += credits

    return {
        "attempted": attempted_count,
        "totalE": total_e_credits,
        "totalM": total_m_credits,
        "totalA": total_a_credits,
        "totalNA": total_na_credits,
    }


def calculate_rank_score(total_e_credits, total_m_credits, total_a_credits, total_na_credits):
    remaining_credits = max_credits_per_subject

    counted_e_credits = min(total_e_credits, remaining_credits)
    remaining_credits -= counted_e_credits

    counted_m_credits = min(total_m_credits, remaining_credits)
    remaining_credits -= counted_m_credits

    counted_a_credits = min(total_a_credits, remaining_credits)

    credit_by_grade = {
        "E": counted_e_credits,
        "M": counted_m_credits,
        "A": counted_a_credits,
        "NA": total_na_credits,
    }

    score_by_grade = {
        "E": counted_e_credits * grade_points["Excellence"],
        "M": counted_m_credits * grade_points["Merit"],
        "A": counted_a_credits * grade_points["Achieved"],
        "NA": 0,
    }

    counted_credits = counted_e_credits + counted_m_credits + counted_a_credits
    rank_score = score_by_grade["E"] + score_by_grade["M"] + score_by_grade["A"]

    return {
        "creditByGrade": credit_by_grade,
        "scoreByGrade": score_by_grade,
        "countedCredits": counted_credits,
        "rankScore": rank_score,
    }


def calculate_result_for_each_subject(subject_name, grade_data):
    total_credits = count_total_credits(grade_data)

    rank_result = calculate_rank_score(
        total_credits["totalE"],
        total_credits["totalM"],
        total_credits["totalA"],
        total_credits["totalNA"],
    )

    return {
        "subjectName": subject_name,
        "attempted": total_credits["attempted"],
        "creditByGrade": rank_result["creditByGrade"],
        "scoreByGrade": rank_result["scoreByGrade"],
        "countedCredits": rank_result["countedCredits"],
        "rankScore": rank_result["rankScore"],
    }


def summary(results):
    total_score = sum(item["rankScore"] for item in results)
    total_attempted = sum(item["attempted"] for item in results)
    total_counted_credits = sum(item["countedCredits"] for item in results)

    lowest_subjects = []
    if results:
        min_score = min(item["rankScore"] for item in results)
        lowest_subjects = [item["subjectName"] for item in results if item["rankScore"] == min_score]

    return {
        "totalScore": total_score,
        "totalAttempted": total_attempted,
        "totalCountedCredits": total_counted_credits,
        "lowestSubjects": lowest_subjects,
        "maxRankScorePerSubject": max_rank_score_per_subject,
    }


def calculate_results_for_all_subjects(subjects):
    results = [
        calculate_result_for_each_subject(
            subject.get("subjectName", ""),
            subject.get("gradeData", []),
        )
        for subject in subjects
    ]

    return {
        "results": results,
        "summary": summary(results),
    }

