// node --check "c:/Users/USUARIO/Desktop/U DE CATALUÑA/PROGRAMACION/app.js"
// ==========================================
// SECCIÓN: EQUIVALENTE A: script.js
// ==========================================
// <script id="app-script">
        
        // --- ESTADO GLOBAL DE LA APLICACIÓN (STATE) ---
        let products = {
            papa: { name: "Papa", stock: 100, originalStock: 100, price: 4500, sold: 0 },
            platano: { name: "Plátano", stock: 50, originalStock: 50, price: 3000, sold: 0 },
            tomate: { name: "Tomate", stock: 30, originalStock: 30, price: 2000, sold: 0 },
            cebolla: { name: "Cebolla", stock: 30, originalStock: 30, price: 2000, sold: 0 },
            papa_criolla: { name: "Papa criolla", stock: 50, originalStock: 50, price: 6000, sold: 0 },
            zanahoria: { name: "Zanahoria", stock: 50, originalStock: 50, price: 4000, sold: 0 },
            repollo: { name: "Repollo", stock: 30, originalStock: 30, price: 2500, sold: 0 },
            habichuela: { name: "Habichuela", stock: 20, originalStock: 20, price: 5000, sold: 0 },
            frijol: { name: "Frijol", stock: 20, originalStock: 20, price: 12000, sold: 0 },
            yuca: { name: "Yuca", stock: 20, originalStock: 20, price: 2250, sold: 0 },
            arveja: { name: "Arveja", stock: 20, originalStock: 20, price: 7000, sold: 0 }
        };

        let cart = [];
        let transactions = [];
        let restockHistory = [];

        let config = {
            lowStockLimit: 25,
            promoEnabled: true,
            promoPriceTomate: 1500,
            promoDay: 6, // Sábado
            promoStartHour: 8,
            promoEndHour: 12
        };

        let simulatedTime = {
            day: 6, // Sábado por defecto
            hour: 9.5 // 9:30 AM
        };

        let chartInstance = null;

        // --- SISTEMA DE NAVEGACIÓN ENTRE SECCIONES ---
        function switchTab(tabId) {
            document.querySelectorAll('.tab-content').forEach(element => {
                element.classList.add('hidden');
            });
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.classList.remove('bg-white', 'text-emerald-800', 'shadow');
                btn.classList.add('text-emerald-100', 'hover:text-white', 'hover:bg-emerald-700/50');
            });

            document.getElementById(`tab-${tabId}`).classList.remove('hidden');

            const activeBtn = document.getElementById(`tab-btn-${tabId}`);
            activeBtn.classList.remove('text-emerald-100', 'hover:text-white', 'hover:bg-emerald-700/50');
            activeBtn.classList.add('bg-white', 'text-emerald-800', 'shadow');

            // Refrescar paneles especializados al activar
            if (tabId === 'admin') {
                updateAdminDashboard();
            } else if (tabId === 'abastecer') {
                updateRestockVisuals();
            } else if (tabId === 'ventas') {
                renderInventory();
                updateSubtotal();
            }
        }

        // --- STREAMING_CHUNK: Creando el sistema de alertas flotantes (No blocking alerts) ---
        // --- SISTEMA DE ALERTAS TOASTS (Evita alert() y confirm() nativos) ---
        function showNotification(title, message, type = 'info') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            toast.className = `p-4 rounded-xl shadow-xl border flex gap-3 transition-all duration-300 transform translate-y-2 opacity-0 pointer-events-auto max-w-sm `;
            
            if (type === 'success') {
                toast.className += 'bg-emerald-50 border-emerald-200 text-emerald-800';
            } else if (type === 'warning') {
                toast.className += 'bg-amber-50 border-amber-200 text-amber-800';
            } else if (type === 'error') {
                toast.className += 'bg-rose-50 border-rose-200 text-rose-800';
            } else {
                toast.className += 'bg-blue-50 border-blue-200 text-blue-800';
            }

            toast.innerHTML = `
                <div class="flex-1">
                    <h4 class="font-bold text-xs uppercase tracking-wider">${title}</h4>
                    <p class="text-xs mt-0.5">${message}</p>
                </div>
                <button onclick="this.parentElement.remove()" class="text-xs font-semibold opacity-70 hover:opacity-100">✕</button>
            `;

            container.appendChild(toast);
            setTimeout(() => {
                toast.classList.remove('translate-y-2', 'opacity-0');
            }, 50);

            setTimeout(() => {
                toast.classList.add('translate-y-2', 'opacity-0');
                setTimeout(() => toast.remove(), 300);
            }, 4500);
        }

        // --- MANEJO DEL MOTOR DE PRECIOS Y PROMOCIÓN ---
        function getProductPrice(productId) {
            const prod = products[productId];
            if (!prod) return 0;

            if (productId === 'tomate' && config.promoEnabled) {
                // Validación de horas y días simulados
                if (simulatedTime.day === config.promoDay && 
                    simulatedTime.hour >= config.promoStartHour && 
                    simulatedTime.hour <= config.promoEndHour) {
                    return config.promoPriceTomate;
                }
            }
            return prod.price;
        }

        // --- CONFIGURACIÓN DEL SIMULADOR DE TIEMPO ---
        function initTimeSimulator() {
            const daySelect = document.getElementById('sim-day');
            const hourSelect = document.getElementById('sim-hour');
            const display = document.getElementById('display-time-simulated');

            function updateTimeState() {
                simulatedTime.day = parseInt(daySelect.value);
                simulatedTime.hour = parseFloat(hourSelect.value);
                
                const daysOfWeek = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
                const dayText = daysOfWeek[simulatedTime.day];
                
                let hourText = "";
                if (simulatedTime.hour === 9.5) hourText = "09:30 AM";
                else if (simulatedTime.hour === 11.5) hourText = "11:30 AM";
                else {
                    const h = Math.floor(simulatedTime.hour);
                    const ampm = h >= 12 ? 'PM' : 'AM';
                    const displayHour = h > 12 ? h - 12 : h;
                    hourText = `${displayHour.toString().padStart(2, '0')}:00 ${ampm}`;
                }

                display.innerText = `${dayText}, ${hourText}`;
                
                updateSubtotal();
                renderInventory();
                
                if (simulatedTime.day === 6 && simulatedTime.hour >= 8 && simulatedTime.hour <= 12 && config.promoEnabled) {
                    showNotification("Promo Activa", "Modo Sábado: El tomate bajó a $1.500 por Kilo", "warning");
                }
            }

            daySelect.addEventListener('change', updateTimeState);
            hourSelect.addEventListener('change', updateTimeState);
            updateTimeState();
        }

        // Formateador estándar de moneda local (Pesos colombianos)
        function formatCurrency(val) {
            return '$' + Math.round(val).toLocaleString('de-DE');
        }

        // --- STREAMING_CHUNK: Implementando lógica del carrito de ventas POS ---
        // --- LÓGICA DE VENTAS / POS ---
        function populatePOSSelectors() {
            const selectSales = document.getElementById('sales-product');
            const selectRestock = document.getElementById('restock-product');
            
            selectSales.innerHTML = '';
            selectRestock.innerHTML = '';

            Object.keys(products).forEach(key => {
                const prod = products[key];
                
                const optSales = document.createElement('option');
                optSales.value = key;
                optSales.innerText = prod.name;
                selectSales.appendChild(optSales);

                const optRestock = document.createElement('option');
                optRestock.value = key;
                optRestock.innerText = prod.name;
                selectRestock.appendChild(optRestock);
            });

            updateSubtotal();
        }

        function updateSubtotal() {
            const productId = document.getElementById('sales-product').value;
            const qtyInput = document.getElementById('sales-qty');
            let qty = parseFloat(qtyInput.value) || 0;
            const currentPrice = getProductPrice(productId);
            const prod = products[productId];

            if (prod) {
                document.getElementById('sales-current-price').innerText = formatCurrency(currentPrice);
                document.getElementById('sales-max-stock-info').innerText = `Stock máx: ${prod.stock.toFixed(1)} kg`;
                
                const promoIndicator = document.getElementById('sales-promo-indicator');
                if (productId === 'tomate' && currentPrice < prod.price) {
                    promoIndicator.classList.remove('hidden');
                } else {
                    promoIndicator.classList.add('hidden');
                }

                if (qty > prod.stock) {
                    qtyInput.value = prod.stock.toFixed(1);
                    qty = prod.stock;
                    showNotification("Ajuste automático", `Cantidad igualada al stock disponible actual de ${prod.stock.toFixed(1)} kg`, "warning");
                }

                const subtotal = qty * currentPrice;
                document.getElementById('sales-formula').innerText = `${qty.toFixed(1)} kg × ${formatCurrency(currentPrice)}`;
                document.getElementById('sales-subtotal-val').innerText = formatCurrency(subtotal);
            }
        }

        // Agregar ítem al carrito de compras local
        function addToCart() {
            const productId = document.getElementById('sales-product').value;
            const qtyInput = document.getElementById('sales-qty');
            const qty = parseFloat(qtyInput.value) || 0;

            if (qty <= 0) {
                showNotification("Error de cantidad", "Debes ingresar un valor superior a 0.0 Kilos", "error");
                return;
            }

            const prod = products[productId];
            const currentPrice = getProductPrice(productId);

            const existingCartItem = cart.find(item => item.productId === productId);
            const alreadyInCartQty = existingCartItem ? existingCartItem.qty : 0;
            const totalRequested = qty + alreadyInCartQty;

            if (totalRequested > prod.stock) {
                showNotification("Stock Insuficiente", `Solo hay ${prod.stock.toFixed(1)} kg de ${prod.name}. Ya agregaste ${alreadyInCartQty.toFixed(1)} kg al carrito.`, "error");
                return;
            }

            if (existingCartItem) {
                existingCartItem.qty = totalRequested;
                existingCartItem.subtotal = totalRequested * currentPrice;
            } else {
                cart.push({
                    productId: productId,
                    name: prod.name,
                    price: currentPrice,
                    qty: qty,
                    subtotal: qty * currentPrice
                });
            }

            qtyInput.value = '';
            showNotification("Carrito Actualizado", `${prod.name} sumado a la venta en curso`, "success");
            renderCart();
            updateSubtotal();
            renderInventory();
        }

        // Renderizado del carrito
        function renderCart() {
            const list = document.getElementById('cart-list');
            list.innerHTML = '';

            if (cart.length === 0) {
                list.innerHTML = '<div class="text-center text-xs text-slate-400 py-6">El carrito está vacío. Agrega legumbres para vender.</div>';
                document.getElementById('cart-total').innerText = formatCurrency(0);
                return;
            }

            let total = 0;
            cart.forEach((item, index) => {
                total += item.subtotal;
                const row = document.createElement('div');
                row.className = "flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs";
                row.innerHTML = `
                    <div class="flex-1">
                        <div class="flex items-center gap-1.5">
                            <span class="font-bold text-slate-800">${item.name}</span>
                            ${item.productId === 'tomate' && item.price < products.tomate.price ? '<span class="bg-rose-100 text-[9px] text-rose-600 px-1 rounded font-extrabold">PROMO</span>' : ''}
                        </div>
                        <span class="text-slate-400">${item.qty.toFixed(1)} kg × ${formatCurrency(item.price)}</span>
                    </div>
                    <div class="text-right flex items-center gap-3">
                        <span class="font-bold text-slate-700">${formatCurrency(item.subtotal)}</span>
                        <button onclick="removeFromCart(${index})" class="text-rose-500 hover:text-rose-700 font-bold px-1.5 py-0.5 rounded-md hover:bg-rose-50">✕</button>
                    </div>
                `;
                list.appendChild(row);
            });

            document.getElementById('cart-total').innerText = formatCurrency(total);
        }

        function removeFromCart(index) {
            cart.splice(index, 1);
            renderCart();
            updateSubtotal();
            renderInventory();
        }

        function clearCart() {
            cart = [];
            renderCart();
            updateSubtotal();
            renderInventory();
        }

        // Procesar checkout definitivo de venta
        function checkoutCart() {
            if (cart.length === 0) {
                showNotification("Venta Vacía", "No has agregado elementos al carrito.", "warning");
                return;
            }

            const txId = 'FAC-' + Math.floor(100000 + Math.random() * 900000);
            let txTotal = 0;
            let txProducts = [];

            cart.forEach(item => {
                products[item.productId].stock -= item.qty;
                products[item.productId].sold += item.qty;
                txTotal += item.subtotal;
                txProducts.push(`${item.name} (${item.qty.toFixed(1)} kg)`);
            });

            const days = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
            const simDayText = days[simulatedTime.day];
            const displayMin = (simulatedTime.hour % 1) === 0.5 ? "30" : "00";
            const simHourText = `${Math.floor(simulatedTime.hour).toString().padStart(2, '0')}:${displayMin}`;

            transactions.unshift({
                id: txId,
                time: `${simDayText}, ${simHourText}`,
                items: txProducts.join(', '),
                total: txTotal,
                totalKilos: cart.reduce((acc, curr) => acc + curr.qty, 0)
            });

            cart = [];
            
            showNotification("Venta exitosa", `Transacción ${txId} completada por ${formatCurrency(txTotal)}`, "success");
            
            renderCart();
            renderInventory();
            updateGlobalStats();
            updateSubtotal();
            checkLowStockAlerts();
        }

        // --- STREAMING_CHUNK: Creando lógica de renders en tabla de inventario y alertas ---
        // --- GESTIÓN DE RENDER DE TABLA DE INVENTARIO ---
        function renderInventory() {
            const query = document.getElementById('inventory-search').value.toLowerCase();
            const tbody = document.getElementById('inventory-table-body');
            tbody.innerHTML = '';

            Object.keys(products).forEach(key => {
                const prod = products[key];
                
                if (query && !prod.name.toLowerCase().includes(query)) {
                    return;
                }

                const currentPrice = getProductPrice(key);
                const pct = Math.min(100, Math.max(0, (prod.stock / prod.originalStock) * 100));
                
                let barColor = 'bg-emerald-500';
                let rowBg = '';
                const isLowStock = prod.stock < config.lowStockLimit;

                if (prod.stock === 0) {
                    barColor = 'bg-rose-600';
                    rowBg = 'bg-rose-50/70';
                } else if (isLowStock) {
                    barColor = 'bg-amber-500 animate-pulse';
                    rowBg = 'pulse-critical'; // animado mediante css
                }

                const tr = document.createElement('tr');
                tr.className = `${rowBg} border-b border-slate-100 transition-colors hover:bg-slate-50`;
                tr.innerHTML = `
                    <td class="py-3.5 px-4 font-bold text-slate-700">
                        <div class="flex items-center gap-2">
                            <span>${prod.name}</span>
                            ${isLowStock ? '<span class="bg-rose-100 text-[9px] text-rose-600 px-1.5 py-0.5 rounded font-extrabold uppercase animate-bounce">STOCK BAJO</span>' : ''}
                        </div>
                    </td>
                    <td class="py-3.5 px-4 text-center font-bold text-slate-500">
                        ${formatCurrency(currentPrice)}
                        ${key === 'tomate' && currentPrice < prod.price ? '<span class="block text-[9px] text-rose-600 font-extrabold animate-pulse">PROMO ACTIVA</span>' : ''}
                    </td>
                    <td class="py-3.5 px-4">
                        <div class="flex items-center gap-3">
                            <div class="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                                <div class="h-full ${barColor}" style="width: ${pct}%"></div>
                            </div>
                            <span class="text-[10px] text-slate-400 font-bold min-w-[30px] text-right">${Math.round(pct)}%</span>
                        </div>
                    </td>
                    <td class="py-3.5 px-4 text-right font-black text-slate-800">
                        ${prod.stock.toFixed(1)} <span class="text-slate-400 font-normal">kg</span>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        // Monitorear y recalcular el estado de alertas de stock bajo
        function checkLowStockAlerts() {
            let alertsCount = 0;
            Object.keys(products).forEach(key => {
                if (products[key].stock < config.lowStockLimit) {
                    alertsCount++;
                }
            });

            const badge = document.getElementById('low-stock-badge');
            if (alertsCount > 0) {
                badge.className = "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 animate-pulse";
                badge.innerText = `⚠️ ${alertsCount} Alertas de Stock Bajo`;
            } else {
                badge.className = "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800";
                badge.innerText = "✅ Stock Óptimo en todo";
            }
        }

        // --- STREAMING_CHUNK: Integrando controles de reabastecimiento ---
        // --- LÓGICA DE REABASTECIMIENTO (SUMAR KILOS) ---
        function updateRestockVisuals() {
            const productId = document.getElementById('restock-product').value;
            const qty = parseFloat(document.getElementById('restock-qty').value) || 0;
            const prod = products[productId];

            if (prod) {
                document.getElementById('restock-current-stock').innerText = `${prod.stock.toFixed(1)} kg`;
                const projected = prod.stock + qty;
                document.getElementById('restock-projected-stock').innerText = `${projected.toFixed(1)} kg`;
            }
        }

        // Listener de input para reabastecimiento se registra en window.onload

        function performRestock() {
            const productId = document.getElementById('restock-product').value;
            const qty = parseFloat(document.getElementById('restock-qty').value) || 0;
            const confirmCheckbox = document.getElementById('confirm-restock');

            if (qty <= 0) {
                showNotification("Cantidad Inválida", "La cantidad de kilos a ingresar debe ser mayor a 0", "error");
                return;
            }

            if (!confirmCheckbox.checked) {
                showNotification("Autorización", "Por favor marque el cuadro de validación física.", "warning");
                return;
            }

            const prod = products[productId];
            prod.stock += qty;
            
            if (prod.stock > prod.originalStock) {
                prod.originalStock = prod.stock;
            }

            const now = new Date();
            const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
            restockHistory.unshift({
                time: `Hoy ${timeStr}`,
                product: prod.name,
                qty: qty
            });

            document.getElementById('restock-qty').value = '';
            confirmCheckbox.checked = false;

            showNotification("Reabastecido", `Ingreso exitoso de ${qty} kg para ${prod.name}`, "success");
            
            updateRestockVisuals();
            renderRestockHistory();
            renderInventory();
            checkLowStockAlerts();
        }

        function renderRestockHistory() {
            const tbody = document.getElementById('restock-history-body');
            tbody.innerHTML = '';

            if (restockHistory.length === 0) {
                tbody.innerHTML = `<tr><td colspan="3" class="text-center text-slate-400 py-6">No se registran reabastecimientos recientes.</td></tr>`;
                return;
            }

            restockHistory.forEach(item => {
                const tr = document.createElement('tr');
                tr.className = "border-b border-slate-100 hover:bg-slate-50";
                tr.innerHTML = `
                    <td class="py-2.5 px-4 text-slate-500">${item.time}</td>
                    <td class="py-2.5 px-4 font-bold text-slate-700">${item.product}</td>
                    <td class="py-2.5 px-4 text-right font-black text-emerald-600">+${item.qty.toFixed(1)} kg</td>
                `;
                tbody.appendChild(tr);
            });
        }

        // --- STREAMING_CHUNK: Creando el gráfico interactivo de ventas (Chart.js) ---
        // --- SECCIÓN DE DASHBOARD ADMINISTRATIVO Y CHART.JS ---
        function updateAdminDashboard() {
            const list = document.getElementById('admin-sales-list');
            list.innerHTML = '';

            let totalRevenue = 0;
            
            Object.keys(products).forEach(key => {
                const prod = products[key];
                const salesValue = prod.sold * getProductPrice(key);
                totalRevenue += salesValue;

                const itemRow = document.createElement('div');
                itemRow.className = "flex items-center justify-between p-2 bg-slate-50 rounded-lg text-xs hover:bg-slate-100";
                itemRow.innerHTML = `
                    <span class="font-semibold text-slate-700">${prod.name}</span>
                    <div class="text-right">
                        <span class="font-bold text-slate-800">${formatCurrency(salesValue)}</span>
                        <span class="block text-[10px] text-slate-400">${prod.sold.toFixed(1)} kg vendidos</span>
                    </div>
                `;
                list.appendChild(itemRow);
            });

            document.getElementById('admin-sales-total').innerText = formatCurrency(totalRevenue);
            renderTransactionHistory();
            renderComparativeChart();
        }

        function renderTransactionHistory() {
            const tbody = document.getElementById('admin-tx-history');
            tbody.innerHTML = '';

            if (transactions.length === 0) {
                tbody.innerHTML = `<tr><td colspan="4" class="text-center text-slate-400 py-6">No se han registrado ventas hoy.</td></tr>`;
                return;
            }

            transactions.forEach(tx => {
                const tr = document.createElement('tr');
                tr.className = "hover:bg-slate-50";
                tr.innerHTML = `
                    <td class="py-3 px-4 font-bold text-emerald-700">${tx.id}</td>
                    <td class="py-3 px-4 text-slate-500">${tx.time}</td>
                    <td class="py-3 px-4 text-slate-600 truncate max-w-xs">${tx.items}</td>
                    <td class="py-3 px-4 text-right font-black text-slate-800">${formatCurrency(tx.total)}</td>
                `;
                tbody.appendChild(tr);
            });
        }

        function renderComparativeChart() {
            const ctx = document.getElementById('comparativeChart').getContext('2d');
            
            const labels = Object.keys(products).map(k => products[k].name);
            const dataVendido = Object.keys(products).map(k => products[k].sold);
            const dataDisponible = Object.keys(products).map(k => products[k].stock);

            if (chartInstance) {
                chartInstance.destroy();
            }

            chartInstance = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Kilos Vendidos',
                            data: dataVendido,
                            backgroundColor: 'rgba(245, 158, 11, 0.85)',
                            borderColor: 'rgb(245, 158, 11)',
                            borderWidth: 1.5,
                            borderRadius: 4
                        },
                        {
                            label: 'Kilos Disponibles (Stock)',
                            data: dataDisponible,
                            backgroundColor: 'rgba(16, 185, 129, 0.85)',
                            borderColor: 'rgb(16, 185, 129)',
                            borderWidth: 1.5,
                            borderRadius: 4
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                            labels: {
                                font: { family: 'Inter', size: 11, weight: 'bold' },
                                boxWidth: 12
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { display: false },
                            ticks: { font: { family: 'Inter', size: 9, weight: '500' } }
                        },
                        y: {
                            border: { dash: [4, 4] },
                            ticks: { font: { family: 'Inter', size: 10 } }
                        }
                    }
                }
            });
        }

        function changeTimeFilter() {
            showNotification("Filtro Actualizado", "La vista analítica ha sido filtrada para el rango seleccionado.", "info");
            updateAdminDashboard();
        }

        // Actualizar datos globales en encabezado rápido
        function updateGlobalStats() {
            let revenue = transactions.reduce((acc, curr) => acc + curr.total, 0);
            let kilos = transactions.reduce((acc, curr) => acc + curr.totalKilos, 0);

            document.getElementById('stat-revenue').innerText = formatCurrency(revenue);
            document.getElementById('stat-kilos-sold').innerText = `${kilos.toFixed(1)} kg`;
        }

        // --- STREAMING_CHUNK: Creando panel de configuraciones generales ---
        // --- CONFIGURACIÓN GENERAL ---
        function renderConfigPrices() {
            const grid = document.getElementById('config-prices-grid');
            grid.innerHTML = '';

            Object.keys(products).forEach(key => {
                const prod = products[key];
                const card = document.createElement('div');
                card.className = "bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs space-y-1.5 flex flex-col justify-between";
                card.innerHTML = `
                    <span class="font-bold text-slate-700">${prod.name}</span>
                    <div class="flex items-center gap-1">
                        <span class="text-slate-400 font-semibold">$</span>
                        <input type="number" id="price-input-${key}" value="${prod.price}" class="w-full bg-white border border-slate-200 rounded p-1.5 font-black text-slate-800 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500">
                    </div>
                `;
                grid.appendChild(card);
            });
        }

        function saveAllPrices() {
            Object.keys(products).forEach(key => {
                const input = document.getElementById(`price-input-${key}`);
                if (input) {
                    const newPrice = Math.max(0, parseInt(input.value) || 0);
                    products[key].price = newPrice;
                }
            });

            showNotification("Precios Guardados", "Las nuevas tarifas se aplicaron inmediatamente a todas las legumbres.", "success");
            renderInventory();
            updateSubtotal();
        }

        function restoreDefaultPrices() {
            const defaults = {
                papa: 4500, platano: 3000, tomate: 2000, cebolla: 2000,
                papa_criolla: 6000, zanahoria: 4000, repollo: 2500,
                habichuela: 5000, frijol: 12000, yuca: 2250, arveja: 7000
            };

            Object.keys(defaults).forEach(key => {
                const input = document.getElementById(`price-input-${key}`);
                if (input) {
                    input.value = defaults[key];
                }
            });

            showNotification("Valores listados", "Precios restaurados de fábrica en los inputs. Haz click en 'Guardar' para aplicarlos.", "warning");
        }

        function saveLowStockLimit() {
            const limitVal = parseInt(document.getElementById('config-low-stock-limit').value) || 0;
            config.lowStockLimit = limitVal;
            
            showNotification("Configuración Guardada", `Umbral de stock bajo redefinido a ${limitVal} kg`, "success");
            checkLowStockAlerts();
            renderInventory();
        }

        function togglePromoMode() {
            const checkbox = document.getElementById('config-promo-toggle');
            config.promoEnabled = checkbox.checked;

            if (config.promoEnabled) {
                showNotification("Modo Promoción", "Promociones temporales automáticas de fin de semana habilitadas.", "success");
            } else {
                showNotification("Modo Promoción", "Se han deshabilitado todos los descuentos programados.", "info");
            }

            renderInventory();
            updateSubtotal();
        }

        // --- CARGA E INICIALIZACIÓN ---
        window.onload = function() {
            populatePOSSelectors();
            initTimeSimulator();
            renderInventory();
            checkLowStockAlerts();
            renderConfigPrices();
            // Registrar listener de reabastecimiento ahora que el DOM está listo
            const restockQtyEl = document.getElementById('restock-qty');
            if (restockQtyEl) restockQtyEl.addEventListener('input', updateRestockVisuals);
            updateGlobalStats();
        }
    // </script>
// </body>
// </html>