/**
 * cart-global.js
 * Gerenciamento de carrinho global para o projeto
 */

const MLCart = {
    getCart: function() {
        const saved = localStorage.getItem('ml_cart_items');
        return saved ? JSON.parse(saved) : [];
    },

    saveCart: function(items) {
        localStorage.setItem('ml_cart_items', JSON.stringify(items));
        this.updateHeaderBadge();
    },

    addItem: function(product) {
        let items = this.getCart();
        const existingIndex = items.findIndex(item => item.id === product.id && item.color === product.color);
        
        if (existingIndex > -1) {
            items[existingIndex].quantity += (product.quantity || 1);
        } else {
            items.push({
                id: product.id,
                name: product.name,
                price: product.price,
                img: product.img,
                color: product.color || '',
                quantity: product.quantity || 1
            });
        }
        this.saveCart(items);
    },

    removeItem: function(id, color) {
        let items = this.getCart();
        items = items.filter(item => !(item.id === id && item.color === color));
        this.saveCart(items);
    },

    updateQuantity: function(id, color, qty) {
        let items = this.getCart();
        const index = items.findIndex(item => item.id === id && item.color === color);
        if (index > -1) {
            items[index].quantity = Math.max(1, parseInt(qty));
            this.saveCart(items);
        }
    },

    clearCart: function() {
        localStorage.removeItem('ml_cart_items');
        this.updateHeaderBadge();
    },

    getTotal: function() {
        return this.getCart().reduce((sum, item) => sum + (item.price * item.quantity), 0);
    },

    updateHeaderBadge: function() {
        const items = this.getCart();
        const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
        const badges = document.querySelectorAll('.notif-badge, .cart-badge');
        badges.forEach(badge => {
            badge.textContent = totalQty;
            badge.style.display = totalQty > 0 ? 'flex' : 'none';
        });
    },

    // Iniciar checkout com os itens do carrinho
    checkout: function() {
        const items = this.getCart();
        if (items.length === 0) {
            alert('Seu carrinho está vazio!');
            return;
        }

        const totalAmount = this.getTotal();
        
        // Formatar para o estado do checkout existente
        const checkoutItems = items.map(item => {
            // Garantir que o caminho da imagem seja absoluto em relação à raiz
            let cleanImg = item.img.replace(/^(\.\.\/)+/, '');
            return {
                name: item.name + (item.color ? ' - ' + item.color : ''),
                quantity: item.quantity,
                unit_price: item.price,
                img: cleanImg,
                id: item.id,
                color: item.color
            };
        });

        const state = {
            productName: checkoutItems.length === 1 ? checkoutItems[0].name : 'Carrinho de Compras',
            amount: totalAmount,
            productImg: checkoutItems[0].img,
            items: checkoutItems,
            customer: {
                name: '', email: '', phone: '', cpf: '', zipcode: '',
                address: '', number: '', neighborhood: '', city: '', state: ''
            },
            pixCode: '',
            transactionId: ''
        };

        localStorage.setItem('ml_checkout_state', JSON.stringify(state));
        
        const path = window.location.pathname;
        const isSubfolder = path.includes('/camera/') || path.includes('/ventilador/') || path.includes('/climatizador/') || path.includes('/maquinasolda/') || path.includes('/panela/') || path.includes('/parafusadeira/') || path.includes('/poltrona/') || path.includes('/wap/');
        const checkoutPath = isSubfolder ? '../checkout/identificacao.html' : 'checkout/identificacao.html';
        
        window.location.href = checkoutPath;
    }
};

// Inicializar badge ao carregar a página
document.addEventListener('DOMContentLoaded', () => {
    // Se for a primeira vez que o usuário entra no site nesta sessão do navegador,
    // ou se você quiser garantir que o carrinho comece vazio ao subir o projeto:
    if (!sessionStorage.getItem('ml_cart_initialized')) {
        MLCart.clearCart();
        localStorage.removeItem('ml_checkout_state');
        sessionStorage.setItem('ml_cart_initialized', 'true');
    }
    MLCart.updateHeaderBadge();
});
