// frontend/js/rank-checker.js
const API_KEY = "super-secret-bca-key";

document.addEventListener('DOMContentLoaded', async () => {
    const searchForm = document.getElementById('search-form');
    const courseSelect = document.getElementById('course');
    const categorySelect = document.getElementById('category');
    const resultsArea = document.getElementById('results-area');
    const resultsSummary = document.getElementById('results-summary');
    const resultsGrid = document.getElementById('results-grid');
    const loadingSpinner = document.getElementById('loading');

    // Load available courses
    async function loadCourses() {
        try {
            const res = await fetch('/api/rank-checker/courses', {
                headers: { 'x-api-key': API_KEY }
            });
            const courses = await res.json();

            courses.forEach(course => {
                const option = document.createElement('option');
                option.value = course;
                // Cleans up the course name for display
                option.textContent = course.replace(/_/g, ' ').replace(/-/g, ' / ').replace(/\b\w/g, l => l.toUpperCase());
                courseSelect.appendChild(option);
            });
        } catch (error) {
            console.error("Failed to load courses:", error);
        }
    }

    loadCourses();

    // When a course is selected, fetch categories
    courseSelect.addEventListener('change', async (event) => {
        const selectedCourse = event.target.value;
        categorySelect.disabled = true;
        categorySelect.innerHTML = '<option value="" selected disabled>Loading categories...</option>';
        resultsArea.style.display = 'none';

        if (!selectedCourse) {
            categorySelect.innerHTML = '<option value="" selected disabled>-- Select Category --</option>';
            return;
        }

        try {
            const res = await fetch(`/api/rank-checker/details?course=${selectedCourse}`, {
                headers: { 'x-api-key': API_KEY }
            });
            const data = await res.json();

            updateCategoryDropdown(data.categories);
        } catch (error) {
            console.error("Failed to load categories:", error);
            categorySelect.innerHTML = '<option value="" selected disabled>-- Error loading --</option>';
        }
    });

    function updateCategoryDropdown(categories) {
        categorySelect.innerHTML = '<option value="" selected disabled>-- Select Category --</option>';
        if (categories && categories.length > 0) {
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                option.textContent = cat;
                categorySelect.appendChild(option);
            });
            categorySelect.disabled = false;
        } else {
            categorySelect.innerHTML = '<option value="" selected disabled>-- No categories found --</option>';
        }
    }

    // Search form submission
    searchForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const rank = parseInt(document.getElementById('rank').value, 10);
        const category = categorySelect.value;
        const course = courseSelect.value;

        if (!rank || !category || !course) {
            alert('Please select a course, rank, and category.');
            return;
        }

        loadingSpinner.style.display = 'block';
        resultsArea.style.display = 'none';
        resultsGrid.innerHTML = '';

        try {
            const res = await fetch(`/api/rank-checker/search?rank=${rank}&category=${category}&course=${course}`, {
                headers: { 'x-api-key': API_KEY }
            });
            const searchResults = await res.json();
            displayResults(searchResults);
        } catch (error) {
            resultsGrid.innerHTML = `<div class="col-12"><div class="card p-5 text-center"><h3>😢 Oops!</h3><p>An error occurred: ${error.message}. Please try again.</p></div></div>`;
            resultsArea.style.display = 'block';
            resultsSummary.textContent = '';
            console.error("Search error:", error);
        } finally {
            loadingSpinner.style.display = 'none';
        }
    });

    function displayResults(results) {
        resultsArea.style.display = 'block';
        if (results.length === 0) {
            resultsSummary.textContent = '';
            resultsGrid.innerHTML = `<div class="col-12"><div class="card p-5 text-center"><h3>🤔 No Matches Found</h3><p class="text-muted">Based on historical data, no colleges were found with a high or fair chance for your rank.</p></div></div>`;
            return;
        }
        const highCount = results.filter(r => r.chance === 'High').length;
        resultsSummary.innerHTML = `Found <span class="text-primary">${results.length}</span> potential colleges! (<span class="text-success">${highCount} High</span>-chance)`;

        resultsGrid.innerHTML = '';
        results.forEach((college, index) => {
            const chanceBadge = college.chance === 'High' ? `<span class="badge rounded-pill bg-success-subtle text-success border border-success-subtle chance-badge">✅ High Chance</span>` : `<span class="badge rounded-pill bg-warning-subtle text-warning border border-warning-subtle chance-badge">⚠️ Fair Chance</span>`;

            const diffClass = college.rank_difference > 0 ? 'rank-diff-positive' : 'rank-diff-negative';
            const diffSign = college.rank_difference <= 0 ? '' : '+';
            const rankDiffText = `<span class="${diffClass}">${diffSign}${college.rank_difference}</span> vs latest year's cutoff`;

            const col = document.createElement('div');
            col.className = 'col-lg-6 col-md-12 fade-in';
            col.style.animationDelay = `${index * 50}ms`;

            col.innerHTML = `
                <div class="card h-100 shadow-hover border-0">
                    <div class="card-header bg-transparent py-3 border-0">
                        <h5 class="fw-bold mb-1">${college.institute}</h5>
                        <p class="text-muted small mb-0">${college.program}</p>
                    </div>
                    <div class="card-body d-flex flex-column pt-0">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <div><strong>Overall:</strong> ${chanceBadge}</div>
                        </div>
                        <p class="mb-3 small"><strong>Analysis:</strong> ${rankDiffText}</p>
                        <div class="mt-auto chart-container">
                            <canvas id="chart-${index}"></canvas>
                        </div>
                    </div>
                </div>
            `;
            resultsGrid.appendChild(col);
            createIndividualChart(college, index);
        });
    }

    function createIndividualChart(college, index) {
        const ctx = document.getElementById(`chart-${index}`);
        if (!ctx) return;

        const historicalData = [...college.historical_data].reverse();
        const labels = historicalData.map(d => d.year);
        const cutoffData = historicalData.map(d => d.rank);

        new Chart(ctx.getContext('2d'), {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Closing Rank',
                    data: cutoffData,
                    borderColor: '#1A7DA4',
                    backgroundColor: 'rgba(26, 125, 164, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }, {
                    label: 'Your Rank',
                    data: new Array(labels.length).fill(college.your_rank),
                    borderColor: '#DD7F67',
                    borderDash: [5, 5],
                    fill: false,
                    pointRadius: 0
                }]
            },
            options: {
                plugins: {
                    legend: { display: true, position: 'top', labels: { boxWidth: 10, font: { size: 10 } } },
                    tooltip: { mode: 'index', intersect: false }
                },
                scales: {
                    y: {
                        reverse: true,
                        grid: { color: 'rgba(0,0,0,0.05)' },
                        ticks: { font: { size: 10 } }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    }
                },
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }
});
