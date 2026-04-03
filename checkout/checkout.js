/**
 * checkout.js
 * Lógica compartilhada para o checkout em múltiplas páginas
 */

const Checkout = {
    // ─── ESTADO ──────────────────────────────────────────────────────────────
    getState: function() {
        const saved = localStorage.getItem('ml_checkout_state');
        if (saved) return JSON.parse(saved);
        return {
            productName: '',
            amount: 0,
            productImg: '',
            items: [],
            customer: {
                name: '',
                email: '',
                phone: '',
                cpf: '',
                zipcode: '',
                address: '',
                number: '',
                neighborhood: '',
                city: '',
                state: ''
            },
            pixCode: '',
            transactionId: ''
        };
    },

    saveState: function(state) {
        localStorage.setItem('ml_checkout_state', JSON.stringify(state));
    },

    updateCustomer: function(data) {
        const state = this.getState();
        state.customer = { ...state.customer, ...data };
        this.saveState(state);
    },

    // ─── UI ──────────────────────────────────────────────────────────────────
    formatCurrency: function(v) {
        return (v / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    },

    renderSummary: function() {
        const state = this.getState();
        const subtotalEl = document.getElementById('ml-sum-subtotal');
        const totalEl = document.getElementById('ml-sum-total');
        const summaryContainer = document.querySelector('.ml-summary-content');

        if (!summaryContainer) return;

        // Se não houver itens, redirecionar para a home
        if (!state.items || state.items.length === 0) {
            window.location.href = '../index.htm';
            return;
        }

        // Limpar o container de sumário para renderizar múltiplos itens
        summaryContainer.innerHTML = '';

        let totalAmount = 0;

        state.items.forEach((item, index) => {
            const itemAmount = item.unit_price * item.quantity;
            totalAmount += itemAmount;

            let imgSrc = item.img || state.productImg;
            if (imgSrc && !imgSrc.startsWith('http')) {
                // Se o caminho já começa com a pasta do produto (ex: camera/images/...)
                // e estamos na pasta /checkout/, precisamos subir um nível
                let cleanPath = imgSrc.replace(/^(\.\.\/)+/, '');
                imgSrc = '../' + cleanPath;
            }

            const itemHtml = `
                <div class="ml-summary-item" style="display: flex; gap: 12px; margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #eee;">
                    <img src="${imgSrc}" style="width: 64px; height: 64px; object-fit: contain; border-radius: 4px; border: 1px solid #eee;">
                    <div style="flex: 1;">
                        <div style="font-size: 14px; color: #333; margin-bottom: 4px; line-height: 1.2;">${item.name}</div>
                        <div style="display: flex; align-items: center; gap: 10px; margin-top: 8px;">
                            <div class="qty-selector" style="display: flex; align-items: center; border: 1px solid #ddd; border-radius: 4px; overflow: hidden;">
                                <button onclick="Checkout.changeQty(${index}, -1)" style="padding: 2px 8px; background: #f5f5f5; border: none; cursor: pointer;">-</button>
                                <span style="padding: 0 10px; font-size: 14px; min-width: 20px; text-align: center;">${item.quantity}</span>
                                <button onclick="Checkout.changeQty(${index}, 1)" style="padding: 2px 8px; background: #f5f5f5; border: none; cursor: pointer;">+</button>
                            </div>
                            <div style="font-size: 14px; font-weight: 600; color: #333; margin-left: auto;">${this.formatCurrency(itemAmount)}</div>
                            <button onclick="Checkout.removeItem(${index})" style="padding: 4px 8px; background: #ffebee; color: #d32f2f; border: 1px solid #ffcdd2; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 600;">Remover</button>
                        </div>
                    </div>
                </div>
            `;
            summaryContainer.insertAdjacentHTML('beforeend', itemHtml);
        });

        if (subtotalEl) subtotalEl.textContent = this.formatCurrency(totalAmount);
        if (totalEl) totalEl.textContent = this.formatCurrency(totalAmount);
        
        // Adicionar botão "Continuar comprando"
        const continueBtnHtml = `
            <button onclick="window.location.href='../index.htm#produtos-recomendados'" style="width: 100%; padding: 12px; margin-top: 16px; background: #fff; color: var(--ml-blue); border: 2px solid var(--ml-blue); border-radius: 4px; cursor: pointer; font-size: 14px; font-weight: 600; transition: all 0.2s ease;" onmouseover="this.style.background='rgba(52, 131, 250, 0.1)'" onmouseout="this.style.background='#fff'">
                <i class="fa-solid fa-arrow-left" style="margin-right: 8px;"></i>Continuar comprando
            </button>
        `;
        summaryContainer.insertAdjacentHTML('afterend', continueBtnHtml);
        
        // Atualizar o estado com o novo total
        state.amount = totalAmount;
        this.saveState(state);
    },

    changeQty: function(index, delta) {
        const state = this.getState();
        if (state.items[index]) {
            const item = state.items[index];
            item.quantity = Math.max(1, item.quantity + delta);
            this.saveState(state);
            this.renderSummary();
            
            // Sincronizar com o carrinho global
            if (window.MLCart) {
                MLCart.updateQuantity(item.id, item.color, item.quantity);
            }
        }
    },

    removeItem: function(index) {
        const state = this.getState();
        if (state.items[index]) {
            const item = state.items[index];
            state.items.splice(index, 1);
            this.saveState(state);
            this.renderSummary();
            
            // Sincronizar com o carrinho global (REMOÇÃO PERMANENTE)
            if (window.MLCart) {
                MLCart.removeItem(item.id, item.color);
                MLCart.updateHeaderBadge();
            }
            
            // Se o carrinho ficar vazio, redirecionar para a home
            if (state.items.length === 0) {
                window.location.href = '../index.htm';
            }
        }
    },

    renderStepSummaries: function(currentStep) {
        const state = this.getState();
        
        // Sumário Identificação (Step 1)
        if (currentStep > 1) {
            const sum1 = document.getElementById('ml-step-summary-1');
            if (sum1) {
                sum1.innerHTML = `
                    <div class="ml-step-summary">
                        <div class="ml-step-summary-data">
                            <b>${state.customer.name}</b>
                            ${state.customer.email}<br>
                            ${state.customer.phone}
                        </div>
                        <a href="identificacao.html" class="ml-card-edit">Editar</a>
                    </div>
                `;
                sum1.classList.remove('hidden');
                const content1 = document.getElementById('ml-step-content-1');
                if (content1) content1.classList.add('hidden');
            }
        }

        // Sumário Entrega (Step 2)
        if (currentStep > 2) {
            const sum2 = document.getElementById('ml-step-summary-2');
            if (sum2) {
                sum2.innerHTML = `
                    <div class="ml-step-summary">
                        <div class="ml-step-summary-data">
                            <b>Endereço de entrega</b>
                            ${state.customer.address}, ${state.customer.number}<br>
                            ${state.customer.neighborhood} - ${state.customer.city}/${state.customer.state}
                        </div>
                        <a href="entrega.html" class="ml-card-edit">Editar</a>
                    </div>
                `;
                sum2.classList.remove('hidden');
                const content2 = document.getElementById('ml-step-content-2');
                if (content2) content2.classList.add('hidden');
            }
        }
    },

    // ─── MÁSCARAS ────────────────────────────────────────────────────────────
    maskCPF: function(v) {
        v = v.replace(/\D/g, '');
        return v.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4').substring(0, 14);
    },
    maskPhone: function(v) {
        v = v.replace(/\D/g, '');
        if (v.length > 10) return v.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3').substring(0, 15);
        return v.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3').substring(0, 14);
    },
    maskCEP: function(v) {
        v = v.replace(/\D/g, '');
        return v.replace(/(\d{5})(\d{3})/, '$1-$2').substring(0, 9);
    },

    initMasks: function() {
        const phoneInput = document.getElementById('ml-input-phone');
        if (phoneInput) phoneInput.oninput = (e) => e.target.value = this.maskPhone(e.target.value);

        const cpfInput = document.getElementById('ml-input-cpf');
        if (cpfInput) cpfInput.oninput = (e) => e.target.value = this.maskCPF(e.target.value);

        const zipInput = document.getElementById('ml-input-zipcode');
        if (zipInput) {
            zipInput.oninput = (e) => {
                const val = this.maskCEP(e.target.value);
                e.target.value = val;
                if (val.length === 9) {
                    this.fetchAddress(val.replace('-', ''));
                }
            };
        }
    },

    fetchAddress: function(cep) {
        const addrInput = document.getElementById('ml-input-address');
        const neighInput = document.getElementById('ml-input-neighborhood');
        const cityInput = document.getElementById('ml-input-city');
        const stateInput = document.getElementById('ml-input-state');
        const numInput = document.getElementById('ml-input-number');

        if (!addrInput) return;

        addrInput.placeholder = 'Buscando...';
        
        fetch(`https://viacep.com.br/ws/${cep}/json/`)
            .then(res => res.json())
            .then(data => {
                if (!data.erro) {
                    addrInput.value = data.logradouro;
                    neighInput.value = data.bairro;
                    cityInput.value = data.localidade;
                    stateInput.value = data.uf;
                    if (numInput) numInput.focus();
                }
                addrInput.placeholder = 'Rua, Avenida...';
            })
            .catch(() => {
                addrInput.placeholder = 'Rua, Avenida...';
            });
    },

    validateCPF: function(cpf) {
        cpf = cpf.replace(/\D/g, '');
        if (cpf.length !== 11 || !!cpf.match(/(\d)\1{10}/)) return false;
        let add = 0;
        for (let i = 0; i < 9; i++) add += parseInt(cpf.charAt(i)) * (10 - i);
        let rev = 11 - (add % 11);
        if (rev === 10 || rev === 11) rev = 0;
        if (rev !== parseInt(cpf.charAt(9))) return false;
        add = 0;
        for (let i = 0; i < 10; i++) add += parseInt(cpf.charAt(i)) * (11 - i);
        rev = 11 - (add % 11);
        if (rev === 10 || rev === 11) rev = 0;
        if (rev !== parseInt(cpf.charAt(10))) return false;
        return true;
    }
};

// Inicialização básica
document.addEventListener('DOMContentLoaded', () => {
    Checkout.renderSummary();
    Checkout.initMasks();
});
