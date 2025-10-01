// K-Tech Store - Main JavaScript Functions

class KTechStore {
    constructor() {
        this.cart = JSON.parse(localStorage.getItem('cart')) || [];
        this.wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
        this.products = [];
        
        this.init();
    }

    // Initialize the application
    async init() {
        await this.loadProducts();
        this.updateCartCount();
        this.bindEvents();
        this.loadFeaturedProducts();
        this.animateElements();
    }

    // Load products from API
    async loadProducts() {
        try {
            const response = await fetch('tables/products?limit=100');
            const data = await response.json();
            this.products = data.data || [];
        } catch (error) {
            console.error('Error loading products:', error);
            this.products = [];
        }
    }

    // Load featured products on homepage
    loadFeaturedProducts() {
        const featuredContainer = document.getElementById('featuredProducts');
        if (!featuredContainer) return;

        const featuredProducts = this.products.filter(product => product.featured);
        
        if (featuredProducts.length === 0) {
            featuredContainer.innerHTML = `
                <div class="col-span-full text-center py-8">
                    <p class="text-gray-500 text-lg">لا توجد منتجات مميزة حالياً</p>
                </div>
            `;
            return;
        }

        featuredContainer.innerHTML = featuredProducts.map(product => this.createProductCard(product)).join('');
    }

    // Create product card HTML
    createProductCard(product) {
        const isInCart = this.cart.some(item => item.id === product.id);
        const isInWishlist = this.wishlist.some(item => item.id === product.id);
        const discountPercent = product.on_sale && product.original_price > product.price 
            ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
            : 0;

        return `
            <div class="product-card bg-white rounded-lg shadow-md overflow-hidden relative group">
                ${product.on_sale ? `<div class="sale-badge absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-lg text-sm font-bold z-10">-${discountPercent}%</div>` : ''}
                
                <div class="quick-view absolute top-2 right-2 z-10">
                    <button onclick="store.quickView('${product.id}')" class="bg-white rounded-full p-2 shadow-md hover:shadow-lg transition-shadow">
                        <i class="fas fa-eye text-gray-600"></i>
                    </button>
                </div>
                
                <div class="relative overflow-hidden">
                    <img src="${product.image_url}" 
                         alt="${product.name}" 
                         class="product-image w-full h-48 object-cover cursor-pointer"
                         onclick="store.viewProduct('${product.id}')">
                </div>
                
                <div class="p-4">
                    <div class="flex justify-between items-start mb-2">
                        <h3 class="font-semibold text-lg text-gray-800 line-clamp-2 cursor-pointer hover:text-primary" 
                            onclick="store.viewProduct('${product.id}')">
                            ${product.name}
                        </h3>
                        <button onclick="store.toggleWishlist('${product.id}')" 
                                class="wishlist-heart ${isInWishlist ? 'active text-red-500' : 'text-gray-400'} hover:text-red-500">
                            <i class="fas fa-heart"></i>
                        </button>
                    </div>
                    
                    <p class="text-gray-600 text-sm mb-2">${product.brand}</p>
                    
                    <div class="flex items-center mb-3">
                        <div class="rating-stars flex">
                            ${this.generateStars(product.rating)}
                        </div>
                        <span class="text-gray-500 text-sm mr-2">(${product.reviews_count || 0})</span>
                    </div>
                    
                    <div class="flex items-center justify-between mb-4">
                        <div class="flex items-center space-x-2 space-x-reverse">
                            <span class="text-xl font-bold text-primary">${this.formatPrice(product.price)} جنيه</span>
                            ${product.on_sale ? `<span class="price-original text-gray-500 line-through text-sm">${this.formatPrice(product.original_price)}</span>` : ''}
                        </div>
                        <span class="text-sm ${product.stock > 0 ? 'text-green-600' : 'text-red-500'}">
                            ${product.stock > 0 ? `متوفر (${product.stock})` : 'غير متوفر'}
                        </span>
                    </div>
                    
                    <button onclick="store.addToCart('${product.id}')" 
                            class="btn-cart w-full bg-primary hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors ${product.stock <= 0 ? 'opacity-50 cursor-not-allowed' : ''}" 
                            ${product.stock <= 0 ? 'disabled' : ''}>
                        <i class="fas fa-shopping-cart ml-2"></i>
                        ${isInCart ? 'في السلة' : 'أضف للسلة'}
                    </button>
                </div>
            </div>
        `;
    }

    // Generate star rating HTML
    generateStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 !== 0;
        let stars = '';
        
        for (let i = 0; i < fullStars; i++) {
            stars += '<i class="fas fa-star"></i>';
        }
        
        if (hasHalfStar) {
            stars += '<i class="fas fa-star-half-alt"></i>';
        }
        
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
        for (let i = 0; i < emptyStars; i++) {
            stars += '<i class="far fa-star"></i>';
        }
        
        return stars;
    }

    // Format price with commas
    formatPrice(price) {
        return new Intl.NumberFormat('ar-EG').format(price);
    }

    // Add product to cart
    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product || product.stock <= 0) return;

        const existingItem = this.cart.find(item => item.id === productId);
        
        if (existingItem) {
            if (existingItem.quantity < product.stock) {
                existingItem.quantity++;
                this.showMessage('تم زيادة الكمية في السلة', 'success');
            } else {
                this.showMessage('الكمية المتاحة غير كافية', 'error');
                return;
            }
        } else {
            this.cart.push({
                id: productId,
                name: product.name,
                price: product.price,
                image_url: product.image_url,
                quantity: 1
            });
            this.showMessage('تم إضافة المنتج للسلة', 'success');
        }

        this.saveCart();
        this.updateCartCount();
        this.animateCartIcon();
    }

    // Remove from cart
    removeFromCart(productId) {
        this.cart = this.cart.filter(item => item.id !== productId);
        this.saveCart();
        this.updateCartCount();
        this.showMessage('تم حذف المنتج من السلة', 'success');
    }

    // Update cart item quantity
    updateCartQuantity(productId, quantity) {
        const item = this.cart.find(item => item.id === productId);
        if (item) {
            if (quantity <= 0) {
                this.removeFromCart(productId);
            } else {
                item.quantity = quantity;
                this.saveCart();
                this.updateCartCount();
            }
        }
    }

    // Toggle wishlist
    toggleWishlist(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const index = this.wishlist.findIndex(item => item.id === productId);
        
        if (index > -1) {
            this.wishlist.splice(index, 1);
            this.showMessage('تم حذف المنتج من المفضلة', 'success');
        } else {
            this.wishlist.push({
                id: productId,
                name: product.name,
                price: product.price,
                image_url: product.image_url
            });
            this.showMessage('تم إضافة المنتج للمفضلة', 'success');
        }

        this.saveWishlist();
        
        // Update heart icon
        const heartIcon = event.target.closest('button');
        if (heartIcon) {
            heartIcon.classList.toggle('active');
            heartIcon.classList.toggle('text-red-500');
            heartIcon.classList.toggle('text-gray-400');
        }
    }

    // Save cart to localStorage
    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
    }

    // Save wishlist to localStorage
    saveWishlist() {
        localStorage.setItem('wishlist', JSON.stringify(this.wishlist));
    }

    // Update cart count in navigation
    updateCartCount() {
        const cartCount = this.cart.reduce((total, item) => total + item.quantity, 0);
        const cartCountElement = document.getElementById('cartCount');
        if (cartCountElement) {
            cartCountElement.textContent = cartCount;
        }
    }

    // Animate cart icon
    animateCartIcon() {
        const cartIcon = document.querySelector('.fa-shopping-cart').parentElement;
        cartIcon.classList.add('cart-bounce');
        setTimeout(() => cartIcon.classList.remove('cart-bounce'), 600);
    }

    // View single product
    viewProduct(productId) {
        window.location.href = `product.html?id=${productId}`;
    }

    // Quick view modal
    quickView(productId) {
        // Implementation for quick view modal
        console.log('Quick view for product:', productId);
    }

    // Show success/error messages
    showMessage(message, type = 'success') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `fixed top-20 right-4 z-50 px-6 py-3 rounded-lg text-white font-medium shadow-lg ${type === 'success' ? 'success-message' : 'error-message'}`;
        messageDiv.textContent = message;
        
        document.body.appendChild(messageDiv);
        
        setTimeout(() => {
            messageDiv.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => messageDiv.remove(), 300);
        }, 3000);
    }

    // Bind event listeners
    bindEvents() {
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', this.debounce((e) => {
                this.searchProducts(e.target.value);
            }, 300));
        }

        // Category filter
        document.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', () => {
                const category = card.dataset.category;
                window.location.href = `products.html?category=${encodeURIComponent(category)}`;
            });
        });

        // Navbar scroll effect
        window.addEventListener('scroll', () => {
            const navbar = document.querySelector('nav');
            if (window.scrollY > 50) {
                navbar.classList.add('navbar-scrolled');
            } else {
                navbar.classList.remove('navbar-scrolled');
            }
        });
    }

    // Search products
    searchProducts(query) {
        if (query.length < 2) return;
        
        const filteredProducts = this.products.filter(product =>
            product.name.toLowerCase().includes(query.toLowerCase()) ||
            product.brand.toLowerCase().includes(query.toLowerCase()) ||
            product.category.toLowerCase().includes(query.toLowerCase())
        );

        // Update products display if on products page
        this.displaySearchResults(filteredProducts);
    }

    // Display search results
    displaySearchResults(products) {
        // Implementation for search results display
        console.log('Search results:', products);
    }

    // Debounce function for search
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

    // Animate elements on scroll
    animateElements() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.animation = 'fadeInUp 0.6s ease-out';
                }
            });
        });

        document.querySelectorAll('.product-card, .category-card').forEach(el => {
            observer.observe(el);
        });
    }

    // Get cart total
    getCartTotal() {
        return this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    // Clear cart
    clearCart() {
        this.cart = [];
        this.saveCart();
        this.updateCartCount();
    }
}

// Initialize the store when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.store = new KTechStore();
});

// Add CSS for fadeOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateX(0); }
        to { opacity: 0; transform: translateX(100%); }
    }
`;
document.head.appendChild(style);