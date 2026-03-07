const GRADES = ["", "Not Achieved", "Achieved", "Merit", "Excellence"];
const CALCULATE_API = "http://localhost:9191/calculate-batch";
const SUBJECTS_URL = "http://localhost:9191/json/subject.json";
const CHART_COLORS = ["#1d4ed8", "#0f766e", "#16a34a", "#d97706", "#dc2626", "#7c3aed"];
const GRADE_COLORS = {
    E: "#c59d00",
    M: "#38bdf8",
    A: "#16a34a",
    NA: "#dc2626",
};

let allSubjects = {};
let currentSubject = null;

const savedSubjects = new Map();
// hidden area
const show = id => document.getElementById(id).classList.remove("hidden");
const hide = id => document.getElementById(id).classList.add("hidden");

hide("grade-input");

// course selection area
function renderSubjectGrid(subjects) {
    document.getElementById("subject-grid").innerHTML =
        Object.keys(subjects).map(name =>
            `<button class="card-subject" onclick="selectSubject('${name.replace(/'/g, "\\'")}')">${name}</button>`
        ).join("");
}

// saved subjects area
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
                                <td class="cell-grade">${row.grade || "—"}</td>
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
                <td>${standard["Credits"]}</td>
                <td>${standard["Description"]}</td>
                <td><span class="badge badge-${standard["Internal-or-External"].toLowerCase()}">${standard["Internal-or-External"]}</span></td>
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

// buttons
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
        if (savedSubjects.size === 0) {
            throw new Error("please save at least one subject first");
        }

        const subjects = Array.from(savedSubjects.entries()).map(([name, gradeData]) => ({
            subjectName: name,
            gradeData,
        }));

        const response = await fetch(CALCULATE_API, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subjects }),
        });
        if (!response.ok) throw new Error(`server error: ${response.status}`);

        const data = await response.json();
        const results = data.results;
        const summary = data.summary;

        renderResults(results, summary);
        renderScoreInsights(results, summary);

        hide("subject-select");
        hide("grade-input");
        hide("saved-subjects");
        show("result-page");
        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
        alert(`failed to calculate. ${error.message}`);
        console.error(error);
    }
});

// result page: stats
function renderScoreInsights(results, summary) {
    const chartData = results.map((item, index) => ({
        subjectName: item.subjectName,
        rankScore: Number(item.rankScore),
        rankScorePercent: Number(item.rankScorePercent),
        color: CHART_COLORS[index] || "#94a3b8",
    }));
    const minSubjects = summary.lowestSubjects;

    const barMarkup = chartData.map(item => {
        const width = Math.max(0, Math.min(item.rankScorePercent, 100));
        return `
            <div class="statistics-bar-item">
                <div class="statistics-bar-label">${item.subjectName}</div>
                <div class="statistics-bar-track">
                    <div class="statistics-bar-fill" style="width: ${width.toFixed(1)}%; background-color: ${item.color};"></div>
                </div>
                <div class="statistics-bar-value">${item.rankScore}/96</div>
            </div>
        `;
    }).join("");

    document.getElementById("statistics").innerHTML = `
        <div class="statistics-title">Rank Score Distribution Analysis</div>
        <div class="statistics-bar-list">
            ${barMarkup}
        </div>
        <div class="statistics-note">Lowest score subject: <span class="lowest-subject">${minSubjects.join(", ")}</span></div>
    `;
}

// result page: subject cards
function renderResults(results, summary) {
    const totalScore = summary.totalScore;
    const totalAttempted = summary.totalAttempted;
    const totalCountedCredits = summary.totalCountedCredits;

    document.getElementById("result-list").innerHTML = results.map(subjectResult => `
        <div class="result-card">
            <div class="result-subject-name">${subjectResult.subjectName}</div>
            <div class="result-card-content">
                <table class="result-table">
                    <thead>
                        <tr><th>Grade</th><th>Your Credits</th><th>rules</th><th>Score</th></tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><span class="badge badge-excellence">Excellence</span></td>
                            <td>${subjectResult.creditByGrade.E}</td>
                            <td>× 4</td>
                            <td>${subjectResult.scoreByGrade.E}</td>
                        </tr>
                        <tr>
                            <td><span class="badge badge-merit">Merit</span></td>
                            <td>${subjectResult.creditByGrade.M}</td>
                            <td>× 3</td>
                            <td>${subjectResult.scoreByGrade.M}</td>
                        </tr>
                        <tr>
                            <td><span class="badge badge-achieved">Achieved</span></td>
                            <td>${subjectResult.creditByGrade.A}</td>
                            <td>× 2</td>
                            <td>${subjectResult.scoreByGrade.A}</td>
                        </tr>
                        <tr>
                            <td><span class="badge badge-na">Not Achieved</span></td>
                            <td class="na-text">${subjectResult.creditByGrade.NA}</td>
                            <td class="na-text">× 0</td>
                            <td class="na-text">0</td>
                        </tr>
                    </tbody>
                </table>
                ${renderSubjectPieAnalysis(subjectResult)}
            </div>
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

function renderSubjectPieAnalysis(subjectResult) {
    const gradeBreakdown = subjectResult.gradeBreakdown;
    const pieSegments = subjectResult.pieSegments;
    const totalCredits = Number(subjectResult.totalCredits);

    let pieMarkup = "";
    if (totalCredits > 0) {
        const segments = pieSegments
            .map(segment => `${GRADE_COLORS[segment.key]} ${segment.startPercent.toFixed(2)}% ${segment.endPercent.toFixed(2)}%`)
            .join(", ");

        pieMarkup = `<div class="subject-pie-chart chart-animate" style="background: conic-gradient(${segments});"></div>`;
    }

    const legendMarkup = gradeBreakdown.map(item => {
        const valueClass = item.key === "NA" ? "subject-legend-value na-text" : "subject-legend-value";
        return `
            <div class="subject-legend-item">
                <span class="subject-legend-dot" style="background-color: ${GRADE_COLORS[item.key]};"></span>
                <span class="subject-legend-label">${item.label}</span>
                <span class="${valueClass}">${item.value} (${item.percent.toFixed(1)}%)</span>
            </div>
        `;
    }).join("");

    return `
        <div class="subject-analysis">
            <div class="subject-analysis-content">
                ${pieMarkup}
                <div class="subject-legend">${legendMarkup}</div>
            </div>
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
