
// DOM elements

const productForm = document.getElementById('product-form');
const productName = document.getElementById('product-name');
const productPrice = document.getElementById('product-price');
const productCount = document.getElementById('product-count');
const productCategory = document.getElementById('product-category');

const tbody = document.getElementById('tbody');
const search = document.getElementById('search');
const categoryFilter = document.getElementById('category-filter');
const sort = document.getElementById('sort');

const productsTotal = document.getElementById('products-total');
const revenueTotal = document.getElementById('revenue-total');
const stockTotal = document.getElementById('stock-total');
const lowStockTotal = document.getElementById('low-stock-total');

const emptyMessage = document.getElementById('empty-message');
const addBtn = document.getElementById('add-btn');
const cancelEdit = document.getElementById('cancel-edit');
const formTitle = document.getElementById('form-title');

const paginationInfo = document.getElementById('pagination-info');
const pageNumber = document.getElementById('page-number');
const prevPage = document.getElementById('prev-page');
const nextPage = document.getElementById('next-page');

const alertsContainer = document.getElementById('alerts-container');
const stockThreshold = document.getElementById('stock-threshold');

// Application state

const STORAGE_KEY = 'dashboard-products';

const defaultProducts = [
    { id: 1, name: 'MacBook Pro', price: 1500, count: 8, category: 'Electronics' },
    { id: 2, name: 'Samsung TV', price: 850, count: 3, category: 'Electronics' },
    { id: 3, name: 'Wireless Mouse', price: 35, count: 20, category: 'Accessories' },
    { id: 4, name: 'Office Chair', price: 220, count: 4, category: 'Furniture' },
    { id: 5, name: 'Keyboard', price: 75, count: 2, category: 'Accessories' },
    { id: 6, name: 'Winter Jacket', price: 90, count: 0, category: 'Clothing' },
    { id: 7, name: 'Desk Lamp', price: 45, count: 15, category: 'Other' },
    { id: 8, name: 'iPhone', price: 1100, count: 6, category: 'Electronics' },
    { id: 9, name: 'Headphones', price: 120, count: 12, category: 'Accessories' },
    { id: 10, name: 'Wooden Desk', price: 300, count: 5, category: 'Furniture' }
];

function loadProducts() {
    try {
        const storedProducts = localStorage.getItem(STORAGE_KEY);

        if (storedProducts === null) {
            return defaultProducts.map(product => ({ ...product }));
        }

        const parsedProducts = JSON.parse(storedProducts);

        if (!Array.isArray(parsedProducts)) {
            return defaultProducts.map(product => ({ ...product }));
        }

        return parsedProducts.filter(product =>
            Number.isFinite(product.id) &&
            typeof product.name === 'string' &&
            Number.isFinite(product.price) &&
            Number.isInteger(product.count) &&
            product.price > 0 &&
            product.count >= 0 &&
            typeof product.category === 'string'
        );
    } catch {
        return defaultProducts.map(product => ({ ...product }));
    }
}

let products = loadProducts();

let currentPage = 1;
const productsPerPage = 5;

let editingId = null;
let threshold = 5;

let categoryChart = null;
let stockChart = null;

// Persistence

function saveProducts() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    } catch {
        alert('Unable to save products in browser storage.');
    }
}

// Utility functions

function formatCurrency(value) {
    return '$' + value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function getProductStatus(product) {
    if (product.count === 0) return 'out-stock';

    if (product.count <= threshold) return 'low-stock';

    return 'in-stock';
}

function getStatusLabel(product) {
    const status = getProductStatus(product);

    const labels = {
        'in-stock': 'In stock',
        'low-stock': 'Low stock',
        'out-stock': 'Out of stock'
    };

    return labels[status];
}

// HTML escaping

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

// Product filtering and sorting

function getFilteredProducts() {
    const searchValue = search.value.toLowerCase().trim();
    const selectedCategory = categoryFilter.value;
    const sortValue = sort.value;

    let filteredProducts = products.filter(product => {
        const matchesName = product.name
            .toLowerCase()
            .includes(searchValue);

        const matchesCategory =
            selectedCategory === 'all' ||
            product.category === selectedCategory;

        return matchesName && matchesCategory;
    });

    switch (sortValue) {
        case 'name-asc':
            filteredProducts.sort((a, b) =>
                a.name.localeCompare(b.name)
            );
            break;

        case 'price-asc':
            filteredProducts.sort((a, b) => a.price - b.price);
            break;

        case 'price-desc':
            filteredProducts.sort((a, b) => b.price - a.price);
            break;

        case 'stock-asc':
            filteredProducts.sort((a, b) => a.count - b.count);
            break;

        case 'stock-desc':
            filteredProducts.sort((a, b) => b.count - a.count);
            break;
    }

    return filteredProducts;
}

// Render products

function renderProducts() {
    const filteredProducts = getFilteredProducts();

    const totalPages = Math.ceil(
        filteredProducts.length / productsPerPage
    );

    if (currentPage > totalPages) {
        currentPage = Math.max(1, totalPages);
    }

    const start = (currentPage - 1) * productsPerPage;

    const pageProducts = filteredProducts.slice(
        start,
        start + productsPerPage
    );

    let table = '';

    pageProducts.forEach(product => {
        const status = getProductStatus(product);

        table += `
            <tr>
                <td>
                    <strong>${escapeHTML(product.name)}</strong>
                </td>

                <td>${escapeHTML(product.category)}</td>

                <td>
                    <span class="price">
                        ${formatCurrency(product.price)}
                    </span>
                </td>

                <td>
                    <span class="count">
                        ${product.count}
                    </span>
                </td>

                <td>
                    ${formatCurrency(product.price * product.count)}
                </td>

                <td>
                    <span class="status ${status}">
                        ${getStatusLabel(product)}
                    </span>
                </td>

                <td>
                    <div class="row-actions">

                        <button class="edit-btn"
                            data-action="edit"
                            data-id="${product.id}"
                            aria-label="Edit ${escapeHTML(product.name)}">
                            <i class="fas fa-pen"></i>
                        </button>

                        <button class="delete-btn"
                            data-action="delete"
                            data-id="${product.id}"
                            aria-label="Delete ${escapeHTML(product.name)}">
                            <i class="fas fa-trash"></i>
                        </button>

                    </div>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = table;

    emptyMessage.hidden = filteredProducts.length !== 0;

    const firstProduct = filteredProducts.length === 0 ? 0 : start + 1;
    const lastProduct = Math.min(
        start + productsPerPage,
        filteredProducts.length
    );

    paginationInfo.textContent =
        `Showing ${firstProduct}-${lastProduct} of ${filteredProducts.length} products`;

    pageNumber.textContent = `${currentPage} / ${Math.max(1, totalPages)}`;

    prevPage.disabled = currentPage <= 1;
    nextPage.disabled = currentPage >= totalPages;

}

// Dashboard statistics

function updateStatistics() {
    const totalProducts = products.length;

    const totalStock = products.reduce(
        (total, product) => total + product.count, 0
    );

    const inventoryValue = products.reduce(
        (total, product) => total + product.price * product.count, 0
    );

    const lowStockProducts = products.filter(
        product => product.count <= threshold
    ).length;

    productsTotal.textContent = totalProducts;
    stockTotal.textContent = totalStock;

    revenueTotal.textContent = formatCurrency(inventoryValue);

    lowStockTotal.textContent = lowStockProducts;

    document.getElementById('notification-dot').style.display =
        lowStockProducts > 0 ? 'block' : 'none';
}

// Stock alerts

function renderAlerts() {
    const alerts = products.filter(
        product => product.count <= threshold
    );

    if (alerts.length === 0) {
        alertsContainer.innerHTML = `
            <div class="no-alerts">
                <i class="fas fa-check-circle"></i>
                All products have sufficient stock.
            </div>
        `;
        return;
    }

    alertsContainer.innerHTML = alerts.map(product => `
        <div class="alert-item">
            <i class="fas fa-exclamation-circle"></i>

            <div>
                <p><strong>${escapeHTML(product.name)}</strong></p>
                <small>
                    ${product.count === 0
                        ? 'Out of stock'
                        : `${product.count} units remaining`}
                </small>
            </div>
        </div>
    `).join('');
}

// Charts

function updateCharts() {
    if (typeof Chart === 'undefined') return;

    const categories = [...new Set(
        products.map(product => product.category)
    )];

    const categoryValues = categories.map(category =>
        products
            .filter(product => product.category === category)
            .reduce((total, product) =>
                total + product.price * product.count, 0)
    );

    const stockLabels = ['In stock', 'Low stock', 'Out of stock'];

    const stockValues = [
        products.filter(product => getProductStatus(product) === 'in-stock').length,
        products.filter(product => getProductStatus(product) === 'low-stock').length,
        products.filter(product => getProductStatus(product) === 'out-stock').length
    ];

    const isLight = document.body.classList.contains('light-theme');

    const textColor = isLight ? '#475569' : '#cbd5e1';
    const gridColor = isLight ? '#e2e8f0' : '#263449';

    if (categoryChart) {
        categoryChart.destroy();
    }

    if (stockChart) {
        stockChart.destroy();
    }

    const categoryCanvas = document.getElementById('category-chart');
    const stockCanvas = document.getElementById('stock-chart');

    categoryChart = new Chart(categoryCanvas, {
        type: 'bar',

        data: {
            labels: categories,

            datasets: [{
                label: 'Inventory value',
                data: categoryValues,
                backgroundColor: '#6366f1',
                borderRadius: 6,
                maxBarThickness: 45
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                x: {
                    ticks: { color: textColor },
                    grid: { display: false }
                },

                y: {
                    beginAtZero: true,
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                }
            }
        }
    });

    stockChart = new Chart(stockCanvas, {
        type: 'doughnut',

        data: {
            labels: stockLabels,

            datasets: [{
                data: stockValues,
                backgroundColor: ['#16a34a', '#eab308', '#ef4444'],
                borderWidth: 0,
                hoverOffset: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: textColor,
                        padding: 20
                    }
                }
            }
        }
    });
}

// Refresh the dashboard

function refreshDashboard() {
    saveProducts();
    renderProducts();
    updateStatistics();
    renderAlerts();
    updateCharts();
}

// Add product

productForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const name = productName.value.trim();
    const price = Number(productPrice.value);
    const count = Number(productCount.value);
    const category = productCategory.value;

    if (
        !name ||
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isInteger(count) ||
        count < 0 ||
        !category
    ) {
        alert('Please enter valid product information.');
        return;
    }

    if (editingId !== null) {
        const product = products.find(
            product => product.id === editingId
        );

        if (!product) return;

        product.name = name;
        product.price = price;
        product.count = count;
        product.category = category;

    } else {
        const newProduct = {
            id: Date.now() + Math.floor(Math.random() * 1000),
            name,
            price,
            count,
            category
        };

        products.push(newProduct);
    }

    resetForm();
    refreshDashboard();
});

// Edit product

function editProduct(id) {
    const product = products.find(
        product => product.id === id
    );

    if (!product) return;

    editingId = id;

    productName.value = product.name;
    productPrice.value = product.price;
    productCount.value = product.count;
    productCategory.value = product.category;

    formTitle.textContent = 'Edit product';

    addBtn.innerHTML =
        '<i class="fas fa-save"></i> Save changes';

    cancelEdit.hidden = false;

    document.getElementById('products').scrollIntoView({
        behavior: 'smooth'
    });
}

// Reset form

function resetForm() {
    productForm.reset();

    editingId = null;

    formTitle.textContent = 'Add new product';

    addBtn.innerHTML =
        '<i class="fas fa-plus"></i> Add product';

    cancelEdit.hidden = true;
}

cancelEdit.addEventListener('click', resetForm);

// Delete product

function deleteProduct(id) {
    const product = products.find(
        product => product.id === id
    );

    if (!product) return;

    const confirmed = confirm(
        `Are you sure you want to delete ${product.name}?`
    );

    if (!confirmed) return;

    products = products.filter(
        product => product.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    refreshDashboard();
}

// Event delegation

tbody.addEventListener('click', function(e) {
    const button = e.target.closest('button[data-action]');

    if (!button) return;

    const id = Number(button.dataset.id);

    if (button.dataset.action === 'edit') {
        editProduct(id);
    }

    if (button.dataset.action === 'delete') {
        deleteProduct(id);
    }
});

// Search, category and sorting

function resetPagination() {
    currentPage = 1;
    renderProducts();
}

search.addEventListener('input', resetPagination);

categoryFilter.addEventListener('change', resetPagination);

sort.addEventListener('change', resetPagination);

// Pagination

prevPage.addEventListener('click', function() {
    if (currentPage > 1) {
        currentPage--;
        renderProducts();
    }
});

nextPage.addEventListener('click', function() {
    const totalPages = Math.ceil(
        getFilteredProducts().length / productsPerPage
    );

    if (currentPage < totalPages) {
        currentPage++;
        renderProducts();
    }
});

// Export CSV

function exportCSV() {
    if (products.length === 0) {
        alert('There are no products to export.');
        return;
    }

    const headers = [
        'Product',
        'Category',
        'Price',
        'Quantity',
        'Total Value',
        'Status'
    ];

    const rows = products.map(product => [
        product.name,
        product.category,
        product.price,
        product.count,
        product.price * product.count,
        getStatusLabel(product)
    ]);

    const escapeCSV = value => {
        let text = String(value);

        if (/^[\s]*[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [headers, ...rows]
        .map(row => row.map(escapeCSV).join(','))
        .join('\r\n');

    const blob = new Blob(
        ['\uFEFF' + csv],
        { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = 'inventory-report.csv';

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

document.getElementById('export-btn')
    .addEventListener('click', exportCSV);

// Theme management

const themeToggle = document.getElementById('theme-toggle');

function updateThemeIcon() {
    const isLight = document.body.classList.contains('light-theme');

    themeToggle.innerHTML = isLight
        ? '<i class="fas fa-sun"></i>'
        : '<i class="fas fa-moon"></i>';
}

if (localStorage.getItem('dashboard-theme') === 'light') {
    document.body.classList.add('light-theme');
}

updateThemeIcon();

themeToggle.addEventListener('click', function() {
    document.body.classList.toggle('light-theme');

    const theme = document.body.classList.contains('light-theme')
        ? 'light'
        : 'dark';

    localStorage.setItem('dashboard-theme', theme);

    updateThemeIcon();
    updateCharts();
});

// Stock threshold setting

const savedThreshold = Number(
    localStorage.getItem('dashboard-threshold')
);

if (
    Number.isInteger(savedThreshold) &&
    savedThreshold >= 0 &&
    savedThreshold <= 1000 &&
    localStorage.getItem('dashboard-threshold') !== null
) {
    threshold = savedThreshold;
}

stockThreshold.value = threshold;

stockThreshold.addEventListener('change', function() {
    const value = Number(this.value);

    if (!Number.isInteger(value) || value < 0 || value > 1000) {
        this.value = threshold;
        return;
    }

    threshold = value;

    localStorage.setItem('dashboard-threshold', threshold);

    refreshDashboard();
});

// Sidebar navigation

const menu = document.getElementById('menu');
const menuToggle = document.getElementById('menu-toggle');

menuToggle.addEventListener('click', function() {
    menu.classList.toggle('open');
});

document.querySelectorAll('.menu ul li a:not(.log-out)')
    .forEach(link => {
        link.addEventListener('click', function() {
            document.querySelectorAll('.menu ul li a')
                .forEach(item => item.classList.remove('active'));

            this.classList.add('active');
            menu.classList.remove('open');
        });
    });

// Date display

document.getElementById('current-date').textContent =
    new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });

// Reset demo

document.getElementById('logout').addEventListener('click', function(e) {
    e.preventDefault();

    if (!confirm('Reset all inventory data to the original demo products?')) {
        return;
    }

    products = defaultProducts.map(product => ({ ...product }));

    resetForm();

    search.value = '';
    categoryFilter.value = 'all';
    sort.value = 'default';

    currentPage = 1;

    refreshDashboard();
});

// Initial rendering

refreshDashboard();
