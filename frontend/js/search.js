export async function initSearch(input, resultsContainer) {
    const API_KEY = "super-secret-bca-key";
    let debounceTimer;

    input.oninput = () => {
        clearTimeout(debounceTimer);
        const query = input.value.trim().toLowerCase();

        if (query.length < 2) {
            resultsContainer.style.display = "none";
            return;
        }

        debounceTimer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
                    headers: { "x-api-key": API_KEY }
                });
                if (!res.ok) throw new Error("Search failed");
                const matches = await res.json();

                if (matches.length > 0) {
                    resultsContainer.innerHTML = matches.map(m => `
                        <a href="${m.url}" class="search-item d-flex align-items-center p-3 text-decoration-none border-bottom fade-in">
                            <div class="flex-grow-1">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <div class="fw-bold" style="font-size:0.95rem;">${m.title}</div>
                                    <span class="badge ${m.type === 'Subject' ? 'bg-primary' : (m.type === 'Topic' ? 'bg-success' : 'bg-secondary')} rounded-pill" style="font-size:0.65rem;">${m.type}</span>
                                </div>
                                <div class="text-muted small">${m.subtitle}</div>
                            </div>
                            <i class="bi bi-chevron-right ms-3 opacity-50"></i>
                        </a>
                    `).join("");
                    resultsContainer.style.display = "block";
                } else {
                    resultsContainer.innerHTML = '<div class="p-4 text-muted small text-center">No results found for "<b>' + query + '</b>"</div>';
                    resultsContainer.style.display = "block";
                }
            } catch (e) {
                console.error("Search Error:", e);
                resultsContainer.innerHTML = '<div class="p-3 text-danger small text-center">Search unavailable</div>';
                resultsContainer.style.display = "block";
            }
        }, 300); // 300ms debounce
    };

    document.addEventListener("click", (e) => {
        if (!input.contains(e.target) && !resultsContainer.contains(e.target)) {
            resultsContainer.style.display = "none";
        }
    });
}
