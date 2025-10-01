// Products Page JavaScript

class ProductsPage {
    constructor() {
        this.allProducts = [];
        this.filteredProducts = [];
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.currentView = 'grid';
        this.currentSort = 'name';
        
        this.init();
    }

    async init() {
        await this.loadProducts();
        this.populateBrandFilters();
        this.setupEventListeners();
        this.loadFiltersFromURL();
        this.filterProducts();
    }

    async loadProducts() {
        try {
            document.getElementById('loadingSpinner').classList.remove('hidden');
            
            const response = await fetch('tables/products?limit=100');
            const data = await response.json();
            this.allProducts = data.data || [];
            this.filteredProducts = [...this.allProducts];
            
            document.getElementById('loadingSpinner').classList.add('hidden');
        } catch (error) {
            console.error('Error loading products:', error);
            document.getElementById('loadingSpinner').classList.add('hidden');
            this.showError('حدث خطأ في تحميل المنتجات');
        }
    }

    populateBrandFilters() {
        const brands = [...new Set(this.allProducts.map(p => p.brand))].sort();
        const brandFiltersContainer = document.getElementById('brandFilters');
        
        brandFiltersContainer.innerHTML = `
            <label class="flex items-center">
                <input type="radio" name="brand" value="" class="ml-2" checked>
                <span>جميع العلامات</span>
            </label>
            ${brands.map(brand => `
                <label class="flex items-center">
                    <input type="radio" name="brand" value="${brand}" class="ml-2">
                    <span>${brand}</span>
                </label>
            `).join('')}
        `;
    }

    setupEventListeners() {
        // Search input
        document.getElementById('searchInput').addEventListener('input', 
            this.debounce(() => this.filterProducts(), 300)
        );

        // Category filters
        document.querySelectorAll('input[name="category"]').forEach(input => {
            input.addEventListener('change', () => this.filterProducts());
        });

        // Brand filters
        document.addEventListener('change', (e) => {
            if (e.target.name === 'brand') {
                this.filterProducts();
            }
        });

        // Price range
        ['minPrice', 'maxPrice'].forEach(id => {
            document.getElementById(id).addEventListener('input',
                this.debounce(() => this.filterProducts(), 500)
            );
        });

        // Rating filter
        document.querySelectorAll('input[name="rating"]').forEach(input => {
            input.addEventListener('change', () => this.filterProducts());
        });

        // Sale filter
        document.getElementById('onSaleOnly').addEventListener('change', () => this.filterProducts());

        // Sort
        document.getElementById('sortBy').addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.sortProducts();
            this.displayProducts();
        });

        // View toggle
        document.getElementById('gridView').addEventListener('click', () => this.setView('grid'));
        document.getElementById('listView').addEventListener('click', () => this.setView('list'));
    }

    loadFiltersFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        
        // Category from URL
        const category = urlParams.get('category');
        if (category) {
            const categoryInput = document.querySelector(`input[name="category"][value="${category}"]`);
            if (categoryInput) {
                categoryInput.checked = true;
            }
        }

        // Sale filter from URL
        const sale = urlParams.get('sale');
        if (sale === 'true') {
            document.getElementById('onSaleOnly').checked = true;
        }
    }

    filterProducts() {
        let filtered = [...this.allProducts];

        // Search filter
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        if (searchTerm) {
            filtered = filtered.filter(product =>
                product.name.toLowerCase().includes(searchTerm) ||
                product.brand.toLowerCase().includes(searchTerm) ||
                product.category.toLowerCase().includes(searchTerm) ||
                product.description.toLowerCase().includes(searchTerm)
            );
        }

        // Category filter
        const selectedCategory = document.querySelector('input[name="category"]:checked').value;
        if (selectedCategory) {
            filtered = filtered.filter(product => product.category === selectedCategory);
        }

        // Brand filter
        const selectedBrand = document.querySelector('input[name="brand"]:checked')?.value;
        if (selectedBrand) {
            filtered = filtered.filter(product => product.brand === selectedBrand);
        }

        // Price range filter
        const minPrice = parseFloat(document.getElementById('minPrice').value) || 0;
        const maxPrice = parseFloat(document.getElementById('maxPrice').value) || Infinity;
        filtered = filtered.filter(product => 
            product.price >= minPrice && product.price <= maxPrice
        );

        // Rating filter
        const selectedRating = parseFloat(document.querySelector('input[name="rating"]:checked').value) || 0;
        if (selectedRating > 0) {
            filtered = filtered.filter(product => product.rating >= selectedRating);
        }

        // Sale filter
        const onSaleOnly = document.getElementById('onSaleOnly').checked;
        if (onSaleOnly) {
            filtered = filtered.filter(product => product.on_sale);
        }

        this.filteredProducts = filtered;
        this.currentPage = 1;
        this.sortProducts();
        this.displayProducts();
        this.updateResultsCount();
    }

    sortProducts() {
        switch (this.currentSort) {
            case 'name':
                this.filteredProducts.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
                break;
            case 'price-low':
                this.filteredProducts.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                this.filteredProducts.sort((a, b) => b.price - a.price);
                break;
            case 'rating':
                this.filteredProducts.sort((a, b) => b.rating - a.rating);
                break;
            case 'newest':
                this.filteredProducts.sort((a, b) => 
                    new Date(b.created_at) - new Date(a.created_at)
                );
                break;
        }
    }

    displayProducts() {
        const grid = document.getElementById('productsGrid');
        const noResults = document.getElementById('noResults');
        
        if (this.filteredProducts.length === 0) {
            grid.innerHTML = '';
            noResults.classList.remove('hidden');
            this.updatePagination();
            return;
        }

        noResults.classList.add('hidden');

        // Calculate pagination
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const productsToShow = this.filteredProducts.slice(startIndex, endIndex);

        // Set grid layout based on view
        if (this.currentView === 'grid') {
            grid.className = 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6';
            grid.innerHTML = productsToShow.map(product => this.createGridCard(product)).join('');
        } else {
            grid.className = 'space-y-4';
            grid.innerHTML = productsToShow.map(product => this.createListCard(product)).join('');
        }

        this.updatePagination();
    }

    createGridCard(product) {
        return window.store.createProductCard(product);
    }

    createListCard(product) {
        const isInCart = window.store.cart.some(item => item.id === product.id);
        const isInWishlist = window.store.wishlist.some(item => item.id === product.id);
        const discountPercent = product.on_sale && product.original_price > product.price 
            ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
            : 0;

        return `
            <div class="product-card bg-white rounded-lg shadow-md p-6 flex items-center space-x-6 space-x-reverse">
                <div class="relative flex-shrink-0">
                    ${product.on_sale ? `<div class="sale-badge absolute -top-2 -left-2 bg-red-500 text-white px-2 py-1 rounded-lg text-sm font-bold z-10">-${discountPercent}%</div>` : ''}
                    <img src="${product.image_url}" 
                         alt="${product.name}" 
                         class="w-32 h-32 object-cover rounded-lg cursor-pointer"
                         onclick="store.viewProduct('${product.id}')">
                </div>
                
                <div class="flex-1">
                    <div class="flex justify-between items-start mb-2">
                        <h3 class="font-semibold text-xl text-gray-800 cursor-pointer hover:text-primary" 
                            onclick="store.viewProduct('${product.id}')">
                            ${product.name}
                        </h3>
                        <button onclick="store.toggleWishlist('${product.id}')" 
                                class="wishlist-heart ${isInWishlist ? 'active text-red-500' : 'text-gray-400'} hover:text-red-500">
                            <i class="fas fa-heart text-xl"></i>
                        </button>
                    </div>
                    
                    <p class="text-gray-600 mb-2">${product.brand} • ${product.category}</p>
                    
                    <div class="flex items-center mb-3">
                        <div class="rating-stars flex text-yellow-400">
                            ${window.store.generateStars(product.rating)}
                        </div>
                        <span class="text-gray-500 text-sm mr-2">(${product.reviews_count || 0})</span>
                    </div>
                    
                    <p class="text-gray-700 text-sm mb-4 line-clamp-2">${product.description}</p>
                    
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-2 space-x-reverse">
                            <span class="text-2xl font-bold text-primary">${window.store.formatPrice(product.price)} جنيه</span>
                            ${product.on_sale ? `<span class="price-original text-gray-500 line-through">${window.store.formatPrice(product.original_price)}</span>` : ''}
                        </div>
                        
                        <div class="flex items-center space-x-4 space-x-reverse">
                            <span class="text-sm ${product.stock > 0 ? 'text-green-600' : 'text-red-500'}">
                                ${product.stock > 0 ? `متوفر (${product.stock})` : 'غير متوفر'}
                            </span>
                            <button onclick="store.addToCart('${product.id}')" 
                                    class="btn-cart bg-primary hover:bg-blue-700 text-white py-2 px-6 rounded-lg font-medium transition-colors ${product.stock <= 0 ? 'opacity-50 cursor-not-allowed' : ''}" 
                                    ${product.stock <= 0 ? 'disabled' : ''}>
                                <i class="fas fa-shopping-cart ml-2"></i>
                                ${isInCart ? 'في السلة' : 'أضف للسلة'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    setView(view) {
        this.currentView = view;
        
        // Update buttons
        document.getElementById('gridView').className = view === 'grid' 
            ? 'px-3 py-1 bg-primary text-white' 
            : 'px-3 py-1 bg-gray-200 text-gray-700';
        document.getElementById('listView').className = view === 'list' 
            ? 'px-3 py-1 bg-primary text-white' 
            : 'px-3 py-1 bg-gray-200 text-gray-700';
        
        this.displayProducts();
    }

    updateResultsCount() {
        const count = this.filteredProducts.length;
        const total = this.allProducts.length;
        document.getElementById('resultsCount').textContent = 
            `عرض ${count} من أصل ${total} منتج`;
    }

    updatePagination() {
        const totalPages = Math.ceil(this.filteredProducts.length / this.itemsPerPage);
        const paginationContainer = document.getElementById('pagination');
        
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let paginationHTML = '';
        
        // Previous button
        if (this.currentPage > 1) {
            paginationHTML += `
                <button onclick="productsPage.goToPage(${this.currentPage - 1})" 
                        class="px-3 py-2 bg-white border border-gray-300 rounded-r-lg hover:bg-gray-50">
                    <i class="fas fa-chevron-right"></i>
                </button>
            `;
        }

        // Page numbers
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(totalPages, this.currentPage + 2);

        if (startPage > 1) {
            paginationHTML += `
                <button onclick="productsPage.goToPage(1)" 
                        class="px-3 py-2 bg-white border-t border-b border-gray-300 hover:bg-gray-50">
                    1
                </button>
            `;
            if (startPage > 2) {
                paginationHTML += `<span class="px-3 py-2 bg-white border-t border-b border-gray-300">...</span>`;
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <button onclick="productsPage.goToPage(${i})" 
                        class="px-3 py-2 border-t border-b border-gray-300 ${
                            i === this.currentPage 
                                ? 'bg-primary text-white' 
                                : 'bg-white hover:bg-gray-50'
                        }">
                    ${i}
                </button>
            `;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                paginationHTML += `<span class="px-3 py-2 bg-white border-t border-b border-gray-300">...</span>`;
            }
            paginationHTML += `
                <button onclick="productsPage.goToPage(${totalPages})" 
                        class="px-3 py-2 bg-white border-t border-b border-gray-300 hover:bg-gray-50">
                    ${totalPages}
                </button>
            `;
        }

        // Next button
        if (this.currentPage < totalPages) {
            paginationHTML += `
                <button onclick="productsPage.goToPage(${this.currentPage + 1})" 
                        class="px-3 py-2 bg-white border border-gray-300 rounded-l-lg hover:bg-gray-50">
                    <i class="fas fa-chevron-left"></i>
                </button>
            `;
        }

        paginationContainer.innerHTML = `<div class="flex border border-gray-300 rounded-lg overflow-hidden">${paginationHTML}</div>`;
    }

    goToPage(page) {
        this.currentPage = page;
        this.displayProducts();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    clearFilters() {
        // Reset all form inputs
        document.getElementById('searchInput').value = '';
        document.querySelector('input[name="category"][value=""]').checked = true;
        document.querySelector('input[name="brand"][value=""]').checked = true;
        document.getElementById('minPrice').value = '';
        document.getElementById('maxPrice').value = '';
        document.querySelector('input[name="rating"][value=""]').checked = true;
        document.getElementById('onSaleOnly').checked = false;
        
        // Reset sort
        document.getElementById('sortBy').value = 'name';
        this.currentSort = 'name';
        
        // Clear URL parameters
        window.history.replaceState({}, document.title, window.location.pathname);
        
        // Refilter products
        this.filterProducts();
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'fixed top-20 right-4 z-50 px-6 py-3 rounded-lg text-white font-medium shadow-lg error-message';
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            errorDiv.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => errorDiv.remove(), 300);
        }, 3000);
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize products page
document.addEventListener('DOMContentLoaded', () => {
    window.productsPage = new ProductsPage();
});