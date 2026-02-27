#define grade calculation logic
GRADE_POINTS = {
    "Achieved": 2,
    "Merit": 3,
    "Excellence": 4,
}
MAX_CREDITS_PER_SUBJECT = 24


def calculate_result(subject_name, grade_data):
    attempted_exam = 0
    total_e_credits = 0
    total_m_credits = 0
    total_a_credits = 0

    for entry_grade in grade_data:
        grade = entry_grade.get("grade")
        credits = int(entry_grade.get("credits") or 0)

        if grade:
            attempted_exam += 1

        if credits <= 0:
            continue

        if grade == "Excellence":
            total_e_credits += credits
        elif grade == "Merit":
            total_m_credits += credits
        elif grade == "Achieved":
            total_a_credits += credits

    remaining_credits = MAX_CREDITS_PER_SUBJECT

    counted_e_credits = min(total_e_credits, remaining_credits)
    remaining_credits -= counted_e_credits

    counted_m_credits = min(total_m_credits, remaining_credits)
    remaining_credits -= counted_m_credits

    counted_a_credits = min(total_a_credits, remaining_credits)


    credit_by_grade = {
        "E": counted_e_credits,
        "M": counted_m_credits,
        "A": counted_a_credits,
    }

    counted_credits = counted_e_credits + counted_m_credits + counted_a_credits

    rank_score = (
        counted_e_credits * GRADE_POINTS["Excellence"]
        + counted_m_credits * GRADE_POINTS["Merit"]
        + counted_a_credits * GRADE_POINTS["Achieved"]
    )

    return {
        "subjectName": subject_name,
        "attempted": attempted_exam,
        "creditByGrade": credit_by_grade,
        "countedCredits": counted_credits,
        "rankScore": rank_score,
    }

