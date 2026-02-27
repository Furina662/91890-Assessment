const GRADES = ["", "Not Achieved", "Achieved", "Merit", "Excellence"];
const CALCULATE_API = "http://localhost:9191/calculate";
const SUBJECTS_URL = "http://localhost:9191/json/subject.json";

let allSubjects = {};
let currentSubject = null;

const savedSubjects = new Map();
// hidden area
const show = id => document.getElementById(id).classList.remove("hidden");
const hide = id => document.getElementById(id).classList.add("hidden");

hide("grade-input");

//course selction area
function renderSubjectGrid(subjects) {
    document.getElementById("subject-grid").innerHTML =
        Object.keys(subjects).map(name =>
            `<button class="card-subject" onclick="selectSubject('${name.replace(/'/g, "\\'")}')">${name}</button>`
        ).join("");
}

//saved subjects area
function renderSavedSubjects() {
    const count = savedSubjects.size;
    document.getElementById("saved-subjects-status").textContent = "saved " + count + " subjects.";

    if (count === 0) {
        document.getElementById("saved-subjects-list").innerHTML = "no subject saved yet.";
        return;
    }

    document.getElementById("saved-subjects-list").innerHTML =
        Array.from(savedSubjects.entries()).map(([name, gradeData]) => `
            <div class="saved-subject-card">
                <div class="saved-subject-name">${name}</div>
                <table class="saved-standards-table">
                    <thead>
                        <tr><th>Standard</th><th>Grade</th></tr>
                    </thead>
                    <tbody>
                        ${gradeData.map(row => `
                            <tr>
                                <td>${row.standard}</td>
                                <td class="cell-grade grade-${row.grade || "none"}">${row.grade || "—"}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `).join("");
}

// standard grade input area after subject selection
function selectSubject(name) {
    currentSubject = name;
    document.getElementById("selected-subject").textContent = name;

    document.getElementById("tbody-grade-rows").innerHTML =
        allSubjects[name].standards.map(standard => `
            <tr>
                <td>${standard["Assessment-standard"]}</td>
                <td class="align-center">${standard["Credits"]}</td>
                <td>${standard["Description"]}</td>
                <td class="align-center"><span class="badge badge-${standard["Internal-or-External"].toLowerCase()}">${standard["Internal-or-External"]}</span></td>
                <td><select class="select-grade">
                    ${GRADES.map(grade => `<option value="${grade}">${grade || "Not attempted"}</option>`).join("")}
                </select></td>
            </tr>`
        ).join("");

    hide("subject-select"); show("grade-input");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function collectGrades() {
    const selects = document.querySelectorAll("#tbody-grade-rows .select-grade");
    return allSubjects[currentSubject].standards.map((standard, index) => ({
        standard: standard["Assessment-standard"],
        credits: parseInt(standard["Credits"], 10),
        type: standard["Internal-or-External"],
        grade: selects[index].value,
    }));
}

//buttons
document.getElementById("btn-change-subject").addEventListener("click", () => {
    hide("grade-input"); show("subject-select");
});

document.getElementById("btn-save-subject").addEventListener("click", () => {
    savedSubjects.set(currentSubject, collectGrades());
    renderSavedSubjects();
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
});

document.getElementById("btn-calculate").addEventListener("click", async () => {
    try {
        const results = await Promise.all(
            Array.from(savedSubjects.entries()).map(([name, gradeData]) =>
                fetch(CALCULATE_API, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ subjectName: name, gradeData }),
                }).then(response => {
                    if (!response.ok) throw new Error(`server error: ${response.status}`);
                    return response.json();
                })
            )
        );

        hide("subject-select");
        hide("grade-input");
        hide("saved-subjects");
        renderResults(results);
        show("result-page");
        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
        alert(`failed to calculate. ${error.message}`);
        console.error(error);
    }
});

// result page
function renderResults(results) {
    let totalScore = 0;
    let totalAttempted = 0;
    let totalCountedCredits = 0;
    for (const subjectResult of results) {
        totalScore += subjectResult.rankScore || 0;
        totalAttempted += subjectResult.attempted || 0;
        totalCountedCredits += subjectResult.countedCredits || 0;
    }

    document.getElementById("result-list").innerHTML = results.map(subjectResult => `
        <div class="result-card">
            <div class="result-subject-name">${subjectResult.subjectName}</div>
            <table class="result-table">
                <thead>
                    <tr><th>Grade</th><th>Your Credits</th><th>rules</th><th>Score</th></tr>
                </thead>
                <tbody>
                    <tr>
                        <td><span class="badge badge-excellence">Excellence</span></td>
                        <td>${subjectResult.creditByGrade.E}</td>
                        <td>× 4</td>
                        <td>${subjectResult.creditByGrade.E * 4}</td>
                    </tr>
                    <tr>
                        <td><span class="badge badge-merit">Merit</span></td>
                        <td>${subjectResult.creditByGrade.M}</td>
                        <td>× 3</td>
                        <td>${subjectResult.creditByGrade.M * 3}</td>
                    </tr>
                    <tr>
                        <td><span class="badge badge-achieved">Achieved</span></td>
                        <td>${subjectResult.creditByGrade.A}</td>
                        <td>× 2</td>
                        <td>${subjectResult.creditByGrade.A * 2}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `).join("");

    document.getElementById("result-total-row").innerHTML = `
        <div class="result-card">
            <table class="result-table">
                <tbody>
                    <tr>
                        <td><strong>Attempted Standards</strong></td>
                        <td><strong>${totalAttempted}</strong></td>
                    </tr>
                    <tr>
                        <td><strong>Counted Credits</strong></td>
                        <td><strong>${totalCountedCredits}</strong></td>
                    </tr>
                </tbody>
            </table>
        </div>
        <div class="result-total">
            <div class="result-total-label">Total Rank Score is:</div>
            <div class="result-total-score">${totalScore}</div>
        </div>
    `;
}

document.getElementById("btn-back").addEventListener("click", () => {
    hide("result-page");
    show("subject-select");
    show("saved-subjects");
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// load subjects data
fetch(SUBJECTS_URL)
    .then(response => response.json())
    .then(data => {
        allSubjects = data.ncea_level_3_standards;
        renderSubjectGrid(allSubjects);
        renderSavedSubjects();
    })
    .catch(error => {
        document.getElementById("subject-grid").innerHTML = "failed to load subjects.";
        console.error(error);
    });
