// Product Details Page JavaScript

class ProductDetailsPage {
    constructor() {
        this.product = null;
        this.currentImageIndex = 0;
        this.quantity = 1;
        this.maxQuantity = 1;
        
        this.init();
    }

    async init() {
        const productId = this.getProductIdFromURL();
        if (!productId) {
            this.showProductNotFound();
            return;
        }

        await this.loadProduct(productId);
        this.setupEventListeners();
    }

    getProductIdFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('id');
    }

    async loadProduct(productId) {
        try {
            // First try to get product from store if already loaded
            if (window.store && window.store.products.length > 0) {
                this.product = window.store.products.find(p => p.id === productId);
            }

            // If not found in store, load from API
            if (!this.product) {
                const response = await fetch(`tables/products/${productId}`);
                if (response.ok) {
                    this.product = await response.json();
                } else {
                    this.showProductNotFound();
                    return;
                }
            }

            if (this.product) {
                this.displayProduct();
                await this.loadRelatedProducts();
            } else {
                this.showProductNotFound();
            }
        } catch (error) {
            console.error('Error loading product:', error);
            this.showProductNotFound();
        }
    }

    displayProduct() {
        document.getElementById('loadingSpinner').classList.add('hidden');
        document.getElementById('productDetails').classList.remove('hidden');

        // Update page title and breadcrumb
        document.title = `${this.product.name} - K-Tech Store`;
        document.getElementById('productBreadcrumb').textContent = this.product.name;

        // Product images
        this.displayImages();

        // Product info
        document.getElementById('productBrand').textContent = this.product.brand;
        document.getElementById('productName').textContent = this.product.name;
        
        // Rating
        const ratingElement = document.getElementById('productRating');
        ratingElement.innerHTML = window.store.generateStars(this.product.rating);
        document.getElementById('reviewsCount').textContent = `(${this.product.reviews_count || 0} تقييم)`;

        // Price
        document.getElementById('productPrice').textContent = window.store.formatPrice(this.product.price) + ' جنيه';
        
        if (this.product.on_sale && this.product.original_price > this.product.price) {
            const discountPercent = Math.round(((this.product.original_price - this.product.price) / this.product.original_price) * 100);
            
            document.getElementById('originalPrice').classList.remove('hidden');
            document.getElementById('originalPrice').textContent = window.store.formatPrice(this.product.original_price) + ' جنيه';
            
            document.getElementById('discountPercent').classList.remove('hidden');
            document.getElementById('discountPercent').textContent = `-${discountPercent}%`;
            
            document.getElementById('saleBadge').classList.remove('hidden');
            document.getElementById('saleBadge').textContent = `-${discountPercent}%`;
        }

        // Stock status
        this.updateStockStatus();

        // Wishlist button
        this.updateWishlistButton();

        // Product tabs content
        document.getElementById('productDescription').innerHTML = this.product.description || 'لا يوجد وصف متاح';
        document.getElementById('productSpecifications').innerHTML = this.formatSpecifications(this.product.specifications);

        // Set max quantity
        this.maxQuantity = this.product.stock || 0;
        document.getElementById('quantityInput').max = this.maxQuantity;
    }

    displayImages() {
        const mainImage = document.getElementById('mainImage');
        const gallery = this.product.gallery || [this.product.image_url];
        
        // Set main image
        mainImage.src = gallery[0];
        mainImage.alt = this.product.name;

        // Create thumbnails
        const thumbnailGallery = document.getElementById('thumbnailGallery');
        thumbnailGallery.innerHTML = gallery.map((imageUrl, index) => `
            <button onclick="productPage.changeImage(${index})" 
                    class="thumbnail-btn ${index === 0 ? 'active' : ''} border-2 ${index === 0 ? 'border-primary' : 'border-gray-200'} rounded-lg overflow-hidden hover:border-primary transition-colors">
                <img src="${imageUrl}" 
                     alt="${this.product.name}" 
                     class="w-20 h-20 object-cover">
            </button>
        `).join('');
    }

    changeImage(index) {
        const gallery = this.product.gallery || [this.product.image_url];
        
        // Update main image
        document.getElementById('mainImage').src = gallery[index];
        
        // Update thumbnail selection
        document.querySelectorAll('.thumbnail-btn').forEach((btn, i) => {
            if (i === index) {
                btn.classList.add('active');
                btn.classList.remove('border-gray-200');
                btn.classList.add('border-primary');
            } else {
                btn.classList.remove('active');
                btn.classList.remove('border-primary');
                btn.classList.add('border-gray-200');
            }
        });
        
        this.currentImageIndex = index;
    }

    updateStockStatus() {
        const stockElement = document.getElementById('stockStatus');
        const addToCartBtn = document.getElementById('addToCartBtn');
        
        if (this.product.stock > 0) {
            stockElement.innerHTML = `
                <i class="fas fa-check-circle text-green-500 ml-2"></i>
                <span class="text-green-600 font-medium">متوفر في المخزون (${this.product.stock} قطعة)</span>
            `;
            addToCartBtn.disabled = false;
            addToCartBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        } else {
            stockElement.innerHTML = `
                <i class="fas fa-times-circle text-red-500 ml-2"></i>
                <span class="text-red-600 font-medium">غير متوفر حالياً</span>
            `;
            addToCartBtn.disabled = true;
            addToCartBtn.classList.add('opacity-50', 'cursor-not-allowed');
            addToCartBtn.textContent = 'غير متوفر';
        }
    }

    updateWishlistButton() {
        const wishlistBtn = document.getElementById('wishlistBtn');
        const isInWishlist = window.store && window.store.wishlist.some(item => item.id === this.product.id);
        
        if (isInWishlist) {
            wishlistBtn.classList.add('active', 'text-red-500');
            wishlistBtn.classList.remove('text-gray-400');
        } else {
            wishlistBtn.classList.remove('active', 'text-red-500');
            wishlistBtn.classList.add('text-gray-400');
        }
    }

    formatSpecifications(specifications) {
        if (!specifications) return '<p class="text-gray-500">لا توجد مواصفات متاحة</p>';
        
        // If it's HTML, return as is
        if (specifications.includes('<')) {
            return specifications;
        }
        
        // If it's plain text, format it nicely
        const lines = specifications.split('\n').filter(line => line.trim());
        return `
            <div class="space-y-4">
                ${lines.map(line => `
                    <div class="flex justify-between items-center border-b border-gray-100 pb-2">
                        <span class="font-medium text-gray-800">${line}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    increaseQuantity() {
        if (this.quantity < this.maxQuantity) {
            this.quantity++;
            document.getElementById('quantityInput').value = this.quantity;
        }
    }

    decreaseQuantity() {
        if (this.quantity > 1) {
            this.quantity--;
            document.getElementById('quantityInput').value = this.quantity;
        }
    }

    updateQuantityFromInput() {
        const input = document.getElementById('quantityInput');
        const value = parseInt(input.value) || 1;
        this.quantity = Math.max(1, Math.min(value, this.maxQuantity));
        input.value = this.quantity;
    }

    addToCart() {
        if (!this.product || this.product.stock <= 0) return;

        for (let i = 0; i < this.quantity; i++) {
            window.store.addToCart(this.product.id);
        }

        // Update button text temporarily
        const button = document.getElementById('addToCartBtn');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-check ml-2"></i> تم الإضافة!';
        button.classList.remove('bg-primary', 'hover:bg-blue-700');
        button.classList.add('bg-green-500');
        
        setTimeout(() => {
            button.innerHTML = originalText;
            button.classList.remove('bg-green-500');
            button.classList.add('bg-primary', 'hover:bg-blue-700');
        }, 2000);
    }

    buyNow() {
        this.addToCart();
        setTimeout(() => {
            window.location.href = 'cart.html';
        }, 500);
    }

    toggleWishlist() {
        if (!this.product) return;
        
        window.store.toggleWishlist(this.product.id);
        this.updateWishlistButton();
    }

    async loadRelatedProducts() {
        if (!window.store || !window.store.products.length) return;
        
        // Find products in the same category
        const relatedProducts = window.store.products
            .filter(p => p.id !== this.product.id && p.category === this.product.category)
            .slice(0, 4);
        
        const relatedContainer = document.getElementById('relatedProducts');
        
        if (relatedProducts.length === 0) {
            relatedContainer.innerHTML = '<p class="text-gray-500 text-center col-span-full">لا توجد منتجات ذات صلة</p>';
            return;
        }
        
        relatedContainer.innerHTML = relatedProducts.map(product => 
            window.store.createProductCard(product)
        ).join('');
    }

    setupEventListeners() {
        // Quantity input
        document.getElementById('quantityInput').addEventListener('input', () => {
            this.updateQuantityFromInput();
        });

        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    const query = e.target.value.trim();
                    if (query) {
                        window.location.href = `products.html?search=${encodeURIComponent(query)}`;
                    }
                }
            });
        }
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            if (btn.dataset.tab === tabName) {
                btn.classList.add('border-primary', 'text-primary');
                btn.classList.remove('border-transparent', 'text-gray-500');
            } else {
                btn.classList.remove('border-primary', 'text-primary');
                btn.classList.add('border-transparent', 'text-gray-500');
            }
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.add('hidden');
        });
        
        document.getElementById(`${tabName}Tab`).classList.remove('hidden');
    }

    showProductNotFound() {
        document.getElementById('loadingSpinner').classList.add('hidden');
        document.getElementById('productNotFound').classList.remove('hidden');
    }
}

// Initialize product page
document.addEventListener('DOMContentLoaded', () => {
    window.productPage = new ProductDetailsPage();
});