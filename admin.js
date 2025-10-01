// Admin Panel JavaScript

class AdminPanel {
    constructor() {
        this.products = [];
        this.orders = [];
        this.customers = [];
        this.currentTab = 'products';
        this.editingProductId = null;
        
        this.init();
    }

    async init() {
        await this.loadAllData();
        this.setupEventListeners();
        this.updateStats();
        this.displayProducts();
    }

    async loadAllData() {
        try {
            // Load products
            const productsResponse = await fetch('tables/products?limit=100');
            const productsData = await productsResponse.json();
            this.products = productsData.data || [];

            // Load orders
            const ordersResponse = await fetch('tables/orders?limit=100');
            const ordersData = await ordersResponse.json();
            this.orders = ordersData.data || [];

            // Load customers
            const customersResponse = await fetch('tables/customers?limit=100');
            const customersData = await customersResponse.json();
            this.customers = customersData.data || [];

        } catch (error) {
            console.error('Error loading data:', error);
        }
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Product form
        document.getElementById('productForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveProduct();
        });

        // Close modal on backdrop click
        document.getElementById('productModal').addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-backdrop')) {
                this.closeProductModal();
            }
        });
    }

    switchTab(tabName) {
        this.currentTab = tabName;

        // Update tab buttons
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            if (btn.dataset.tab === tabName) {
                btn.classList.add('border-primary', 'text-primary');
                btn.classList.remove('border-transparent', 'text-gray-500');
            } else {
                btn.classList.remove('border-primary', 'text-primary');
                btn.classList.add('border-transparent', 'text-gray-500');
            }
        });

        // Update tab content
        document.querySelectorAll('.admin-tab-content').forEach(content => {
            content.classList.add('hidden');
        });
        
        document.getElementById(`${tabName}Tab`).classList.remove('hidden');

        // Load appropriate data
        switch (tabName) {
            case 'products':
                this.displayProducts();
                break;
            case 'orders':
                this.displayOrders();
                break;
            case 'customers':
                this.displayCustomers();
                break;
        }
    }

    updateStats() {
        document.getElementById('totalProducts').textContent = this.products.length;
        document.getElementById('totalOrders').textContent = this.orders.length;
        document.getElementById('totalCustomers').textContent = this.customers.length;
        document.getElementById('featuredProducts').textContent = this.products.filter(p => p.featured).length;
    }

    displayProducts() {
        const tbody = document.getElementById('productsTableBody');
        
        if (this.products.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="px-6 py-4 text-center text-gray-500">
                        لا توجد منتجات
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.products.map(product => `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4">
                    <div class="flex items-center">
                        <img src="${product.image_url}" alt="${product.name}" class="w-12 h-12 rounded-lg object-cover ml-4">
                        <div>
                            <div class="font-medium text-gray-900">${product.name}</div>
                            <div class="text-sm text-gray-500">${product.brand}</div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 text-sm text-gray-900">${product.category}</td>
                <td class="px-6 py-4 text-sm text-gray-900">${this.formatPrice(product.price)} جنيه</td>
                <td class="px-6 py-4 text-sm">
                    <span class="${product.stock > 10 ? 'text-green-600' : product.stock > 0 ? 'text-yellow-600' : 'text-red-600'}">
                        ${product.stock} قطعة
                    </span>
                </td>
                <td class="px-6 py-4">
                    <div class="flex space-x-2 space-x-reverse">
                        ${product.featured ? '<span class="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">مميز</span>' : ''}
                        ${product.on_sale ? '<span class="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">خصم</span>' : ''}
                        ${product.stock <= 0 ? '<span class="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded-full">نفد</span>' : ''}
                    </div>
                </td>
                <td class="px-6 py-4 text-sm font-medium">
                    <div class="flex space-x-2 space-x-reverse">
                        <button onclick="adminPanel.editProduct('${product.id}')" 
                                class="text-blue-600 hover:text-blue-900">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="adminPanel.deleteProduct('${product.id}')" 
                                class="text-red-600 hover:text-red-900">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    displayOrders() {
        const tbody = document.getElementById('ordersTableBody');
        
        if (this.orders.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="px-6 py-4 text-center text-gray-500">
                        لا توجد طلبات
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.orders.map(order => {
            const customer = this.customers.find(c => c.id === order.customer_id);
            return `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 text-sm font-medium text-gray-900">
                        ${order.id.substring(0, 8)}...
                    </td>
                    <td class="px-6 py-4 text-sm text-gray-900">
                        ${customer ? customer.name : 'غير محدد'}
                    </td>
                    <td class="px-6 py-4 text-sm text-gray-900">
                        ${new Date(order.order_date).toLocaleDateString('ar-EG')}
                    </td>
                    <td class="px-6 py-4 text-sm text-gray-900">
                        ${this.formatPrice(order.total_amount)} جنيه
                    </td>
                    <td class="px-6 py-4">
                        <span class="px-2 py-1 text-xs rounded-full ${this.getStatusColor(order.status)}">
                            ${order.status}
                        </span>
                    </td>
                    <td class="px-6 py-4 text-sm font-medium">
                        <button onclick="adminPanel.viewOrderDetails('${order.id}')" 
                                class="text-blue-600 hover:text-blue-900">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    displayCustomers() {
        const tbody = document.getElementById('customersTableBody');
        
        if (this.customers.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="px-6 py-4 text-center text-gray-500">
                        لا يوجد عملاء
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.customers.map(customer => `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 text-sm font-medium text-gray-900">
                    ${customer.name}
                </td>
                <td class="px-6 py-4 text-sm text-gray-900">
                    ${customer.email}
                </td>
                <td class="px-6 py-4 text-sm text-gray-900">
                    ${customer.phone}
                </td>
                <td class="px-6 py-4 text-sm text-gray-900">
                    ${customer.city}
                </td>
                <td class="px-6 py-4 text-sm text-gray-900">
                    ${new Date(customer.created_at).toLocaleDateString('ar-EG')}
                </td>
            </tr>
        `).join('');
    }

    showAddProductModal() {
        this.editingProductId = null;
        document.getElementById('productModalTitle').textContent = 'إضافة منتج جديد';
        document.getElementById('productForm').reset();
        document.getElementById('productModal').classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    editProduct(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        this.editingProductId = productId;
        document.getElementById('productModalTitle').textContent = 'تعديل المنتج';

        // Populate form
        const form = document.getElementById('productForm');
        Object.keys(product).forEach(key => {
            const input = form.querySelector(`[name="${key}"]`);
            if (input) {
                if (input.type === 'checkbox') {
                    input.checked = product[key];
                } else {
                    input.value = product[key] || '';
                }
            }
        });

        document.getElementById('productModal').classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    async deleteProduct(productId) {
        if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;

        try {
            const response = await fetch(`tables/products/${productId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.products = this.products.filter(p => p.id !== productId);
                this.displayProducts();
                this.updateStats();
                this.showMessage('تم حذف المنتج بنجاح', 'success');
            } else {
                throw new Error('فشل في حذف المنتج');
            }
        } catch (error) {
            console.error('Error deleting product:', error);
            this.showMessage('حدث خطأ أثناء حذف المنتج', 'error');
        }
    }

    async saveProduct() {
        const form = document.getElementById('productForm');
        const formData = new FormData(form);
        
        const productData = {
            name: formData.get('name'),
            brand: formData.get('brand'),
            category: formData.get('category'),
            description: formData.get('description') || '',
            price: parseFloat(formData.get('price')),
            original_price: parseFloat(formData.get('original_price')) || parseFloat(formData.get('price')),
            stock: parseInt(formData.get('stock')),
            image_url: formData.get('image_url'),
            rating: parseFloat(formData.get('rating')) || 4.5,
            reviews_count: parseInt(formData.get('reviews_count')) || 0,
            featured: formData.get('featured') === 'on',
            on_sale: formData.get('on_sale') === 'on',
            specifications: formData.get('specifications') || '',
            gallery: [formData.get('image_url')] // Simple gallery with main image
        };

        try {
            let response;
            
            if (this.editingProductId) {
                // Update existing product
                response = await fetch(`tables/products/${this.editingProductId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(productData)
                });
            } else {
                // Create new product
                response = await fetch('tables/products', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(productData)
                });
            }

            if (response.ok) {
                const savedProduct = await response.json();
                
                if (this.editingProductId) {
                    // Update in local array
                    const index = this.products.findIndex(p => p.id === this.editingProductId);
                    if (index > -1) {
                        this.products[index] = savedProduct;
                    }
                } else {
                    // Add to local array
                    this.products.push(savedProduct);
                }

                this.displayProducts();
                this.updateStats();
                this.closeProductModal();
                this.showMessage(
                    this.editingProductId ? 'تم تحديث المنتج بنجاح' : 'تم إضافة المنتج بنجاح', 
                    'success'
                );
            } else {
                throw new Error('فشل في حفظ المنتج');
            }
        } catch (error) {
            console.error('Error saving product:', error);
            this.showMessage('حدث خطأ أثناء حفظ المنتج', 'error');
        }
    }

    closeProductModal() {
        document.getElementById('productModal').classList.add('hidden');
        document.body.style.overflow = 'auto';
        this.editingProductId = null;
    }

    viewOrderDetails(orderId) {
        const order = this.orders.find(o => o.id === orderId);
        if (!order) return;

        const customer = this.customers.find(c => c.id === order.customer_id);
        
        alert(`
تفاصيل الطلب:
رقم الطلب: ${order.id}
العميل: ${customer ? customer.name : 'غير محدد'}
التاريخ: ${new Date(order.order_date).toLocaleString('ar-EG')}
المبلغ: ${this.formatPrice(order.total_amount)} جنيه
الحالة: ${order.status}
طريقة الدفع: ${order.payment_method}
عنوان التوصيل: ${order.shipping_address}
        `);
    }

    getStatusColor(status) {
        const colors = {
            'جديد': 'bg-blue-100 text-blue-800',
            'قيد التجهيز': 'bg-yellow-100 text-yellow-800',
            'في الطريق': 'bg-purple-100 text-purple-800',
            'تم التوصيل': 'bg-green-100 text-green-800',
            'ملغي': 'bg-red-100 text-red-800'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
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

// Initialize admin panel
document.addEventListener('DOMContentLoaded', () => {
    window.adminPanel = new AdminPanel();
});