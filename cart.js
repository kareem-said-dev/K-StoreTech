// Shopping Cart Page JavaScript

class CartPage {
    constructor() {
        this.cart = [];
        this.subtotal = 0;
        this.shipping = 0;
        this.tax = 0;
        this.total = 0;
        this.shippingThreshold = 500; // Free shipping threshold
        this.taxRate = 0.14; // 14% VAT
        
        this.init();
    }

    init() {
        this.loadCart();
        this.setupEventListeners();
        this.displayCart();
    }

    loadCart() {
        this.cart = JSON.parse(localStorage.getItem('cart')) || [];
    }

    setupEventListeners() {
        // Checkout form
        document.getElementById('checkoutForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitOrder();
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

        // Close modal on backdrop click
        document.getElementById('checkoutModal').addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-backdrop')) {
                this.closeCheckoutModal();
            }
        });
    }

    displayCart() {
        if (this.cart.length === 0) {
            document.getElementById('emptyCart').classList.remove('hidden');
            document.getElementById('cartContent').classList.add('hidden');
            return;
        }

        document.getElementById('emptyCart').classList.add('hidden');
        document.getElementById('cartContent').classList.remove('hidden');

        this.renderCartItems();
        this.calculateTotals();
        this.updateSummary();
    }

    renderCartItems() {
        const cartItemsContainer = document.getElementById('cartItems');
        const itemsCount = this.cart.reduce((total, item) => total + item.quantity, 0);
        
        document.getElementById('cartItemsCount').textContent = itemsCount;

        cartItemsContainer.innerHTML = this.cart.map(item => `
            <div class="cart-item p-6 flex items-center space-x-4 space-x-reverse" data-id="${item.id}">
                <div class="flex-shrink-0">
                    <img src="${item.image_url}" 
                         alt="${item.name}" 
                         class="w-20 h-20 object-cover rounded-lg">
                </div>
                
                <div class="flex-1">
                    <h3 class="font-semibold text-lg text-gray-900">${item.name}</h3>
                    <p class="text-gray-600 text-sm mt-1">سعر الوحدة: ${this.formatPrice(item.price)} جنيه</p>
                </div>
                
                <div class="flex items-center space-x-3 space-x-reverse">
                    <!-- Quantity Controls -->
                    <div class="flex border border-gray-300 rounded-lg overflow-hidden">
                        <button onclick="cartPage.decreaseQuantity('${item.id}')" 
                                class="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 ${item.quantity <= 1 ? 'opacity-50 cursor-not-allowed' : ''}"
                                ${item.quantity <= 1 ? 'disabled' : ''}>
                            <i class="fas fa-minus"></i>
                        </button>
                        <span class="px-4 py-2 bg-white font-medium min-w-[3rem] text-center">${item.quantity}</span>
                        <button onclick="cartPage.increaseQuantity('${item.id}')" 
                                class="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                    
                    <!-- Item Total -->
                    <div class="text-right min-w-[6rem]">
                        <div class="font-semibold text-lg text-primary">${this.formatPrice(item.price * item.quantity)} جنيه</div>
                    </div>
                    
                    <!-- Remove Button -->
                    <button onclick="cartPage.removeItem('${item.id}')" 
                            class="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    increaseQuantity(productId) {
        const item = this.cart.find(item => item.id === productId);
        if (item) {
            item.quantity++;
            this.saveCart();
            this.displayCart();
            this.animateCartUpdate();
        }
    }

    decreaseQuantity(productId) {
        const item = this.cart.find(item => item.id === productId);
        if (item && item.quantity > 1) {
            item.quantity--;
            this.saveCart();
            this.displayCart();
            this.animateCartUpdate();
        }
    }

    removeItem(productId) {
        const itemIndex = this.cart.findIndex(item => item.id === productId);
        if (itemIndex > -1) {
            // Animate removal
            const cartItemElement = document.querySelector(`.cart-item[data-id="${productId}"]`);
            if (cartItemElement) {
                cartItemElement.style.animation = 'fadeOut 0.3s ease-out';
                setTimeout(() => {
                    this.cart.splice(itemIndex, 1);
                    this.saveCart();
                    this.displayCart();
                    window.store.updateCartCount();
                    this.showMessage('تم حذف المنتج من السلة', 'success');
                }, 300);
            }
        }
    }

    clearCart() {
        if (this.cart.length === 0) return;
        
        if (confirm('هل أنت متأكد من إفراغ السلة؟')) {
            this.cart = [];
            this.saveCart();
            this.displayCart();
            window.store.updateCartCount();
            this.showMessage('تم إفراغ السلة', 'success');
        }
    }

    calculateTotals() {
        this.subtotal = this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        
        // Calculate shipping
        this.shipping = this.subtotal >= this.shippingThreshold ? 0 : 50;
        
        // Calculate tax
        this.tax = Math.round((this.subtotal + this.shipping) * this.taxRate);
        
        // Calculate total
        this.total = this.subtotal + this.shipping + this.tax;
    }

    updateSummary() {
        document.getElementById('subtotal').textContent = this.formatPrice(this.subtotal) + ' جنيه';
        document.getElementById('shipping').textContent = this.shipping === 0 ? 'مجاني' : this.formatPrice(this.shipping) + ' جنيه';
        document.getElementById('tax').textContent = this.formatPrice(this.tax) + ' جنيه';
        document.getElementById('total').textContent = this.formatPrice(this.total) + ' جنيه';

        // Update checkout modal summary
        document.getElementById('checkoutSubtotal').textContent = this.formatPrice(this.subtotal) + ' جنيه';
        document.getElementById('checkoutShipping').textContent = this.shipping === 0 ? 'مجاني' : this.formatPrice(this.shipping) + ' جنيه';
        document.getElementById('checkoutTax').textContent = this.formatPrice(this.tax) + ' جنيه';
        document.getElementById('checkoutTotal').textContent = this.formatPrice(this.total) + ' جنيه';
    }

    applyPromoCode() {
        const promoCodeInput = document.getElementById('promoCode');
        const code = promoCodeInput.value.trim().toUpperCase();
        
        if (!code) {
            this.showMessage('يرجى إدخال كود الخصم', 'error');
            return;
        }

        // Sample promo codes
        const promoCodes = {
            'WELCOME10': { discount: 0.1, type: 'percentage', description: 'خصم 10%' },
            'SAVE50': { discount: 50, type: 'fixed', description: 'خصم 50 جنيه' },
            'TECH20': { discount: 0.2, type: 'percentage', description: 'خصم 20%' }
        };

        if (promoCodes[code]) {
            const promo = promoCodes[code];
            let discount = 0;
            
            if (promo.type === 'percentage') {
                discount = Math.round(this.subtotal * promo.discount);
            } else {
                discount = Math.min(promo.discount, this.subtotal);
            }
            
            this.total = Math.max(0, this.total - discount);
            document.getElementById('total').textContent = this.formatPrice(this.total) + ' جنيه';
            document.getElementById('checkoutTotal').textContent = this.formatPrice(this.total) + ' جنيه';
            
            this.showMessage(`تم تطبيق كود الخصم: ${promo.description}`, 'success');
            promoCodeInput.disabled = true;
        } else {
            this.showMessage('كود الخصم غير صحيح', 'error');
        }
    }

    proceedToCheckout() {
        if (this.cart.length === 0) {
            this.showMessage('السلة فارغة', 'error');
            return;
        }

        document.getElementById('checkoutModal').classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    closeCheckoutModal() {
        document.getElementById('checkoutModal').classList.add('hidden');
        document.body.style.overflow = 'auto';
    }

    async submitOrder() {
        const form = document.getElementById('checkoutForm');
        const formData = new FormData(form);
        
        // Prepare order data
        const orderData = {
            customer_id: this.generateCustomerId(),
            order_date: new Date().toISOString(),
            status: 'جديد',
            total_amount: this.total,
            shipping_address: formData.get('address'),
            payment_method: formData.get('payment_method'),
            items: this.cart.map(item => ({
                product_id: item.id,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                total: item.price * item.quantity
            })),
            notes: formData.get('notes') || ''
        };

        // Customer data
        const customerData = {
            name: formData.get('name'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            address: formData.get('address'),
            city: formData.get('city'),
            country: 'مصر'
        };

        try {
            // Save customer
            const customerResponse = await fetch('tables/customers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(customerData)
            });

            if (customerResponse.ok) {
                const customer = await customerResponse.json();
                orderData.customer_id = customer.id;
            }

            // Save order
            const orderResponse = await fetch('tables/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderData)
            });

            if (orderResponse.ok) {
                const order = await orderResponse.json();
                this.showOrderSuccess(order);
                this.clearCartAfterOrder();
                this.closeCheckoutModal();
            } else {
                throw new Error('فشل في حفظ الطلب');
            }
        } catch (error) {
            console.error('Error submitting order:', error);
            this.showMessage('حدث خطأ أثناء إرسال الطلب. يرجى المحاولة مرة أخرى', 'error');
        }
    }

    showOrderSuccess(order) {
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 z-50 flex items-center justify-center';
        modal.innerHTML = `
            <div class="modal-backdrop">
                <div class="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-8 text-center">
                    <i class="fas fa-check-circle text-6xl text-green-500 mb-4"></i>
                    <h2 class="text-2xl font-bold mb-4 text-gray-900">تم تأكيد طلبك!</h2>
                    <p class="text-gray-600 mb-4">رقم الطلب: <strong>${order.id}</strong></p>
                    <p class="text-gray-600 mb-6">سيتم التواصل معك قريباً لتأكيد التوصيل</p>
                    <div class="space-y-3">
                        <button onclick="window.location.href='index.html'" 
                                class="w-full bg-primary hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-medium">
                            العودة للصفحة الرئيسية
                        </button>
                        <button onclick="window.location.href='products.html'" 
                                class="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 px-6 rounded-lg font-medium">
                            متابعة التسوق
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        setTimeout(() => modal.remove(), 10000); // Auto close after 10 seconds
    }

    clearCartAfterOrder() {
        this.cart = [];
        localStorage.removeItem('cart');
        window.store.cart = [];
        window.store.updateCartCount();
    }

    generateCustomerId() {
        return 'cust_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
        window.store.cart = this.cart;
        window.store.updateCartCount();
    }

    animateCartUpdate() {
        // Animate cart count
        const cartIcon = document.querySelector('.fa-shopping-cart').parentElement;
        cartIcon.classList.add('cart-bounce');
        setTimeout(() => cartIcon.classList.remove('cart-bounce'), 600);
    }

    formatPrice(price) {
        return new Intl.NumberFormat('ar-EG').format(Math.round(price));
    }

    showMessage(message, type = 'success') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `fixed top-20 right-4 z-50 px-6 py-3 rounded-lg text-white font-medium shadow-lg ${
            type === 'success' ? 'success-message' : 'error-message'
        }`;
        messageDiv.textContent = message;
        
        document.body.appendChild(messageDiv);
        
        setTimeout(() => {
            messageDiv.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => messageDiv.remove(), 300);
        }, 3000);
    }
}

// Initialize cart page
document.addEventListener('DOMContentLoaded', () => {
    window.cartPage = new CartPage();
});