class AuthService {
    users = [];

    constructor() {
        let localUsers = JSON.parse(localStorage.getItem("users"));

        if (localUsers != null) {
            this.users = localUsers;
        }
        else {
            let admin = new Admin("Manager", "manager@gmail.com", "adminPass123");
            admin.userId = -1;
            this.users.push(admin);
            localStorage.setItem("users", JSON.stringify(this.users));
        }
    }

    checkUser() {
        return JSON.parse(localStorage.getItem("user"));
    }

    checkCurrentUser() {
        let currentUser = this.checkUser();
        let links = document.querySelectorAll(".account");

        for (let i = 0; i < links.length; i++) {
            if (currentUser == null) {
                links[i].href = "login.html";
            }
            else if (currentUser.userRole == "admin") {
                links[i].href = "admin.html";
            }
            else {
                links[i].href = "account.html";
            }
        }
    }

    authorize(email, pass) {
        for (let i = 0; i < this.users.length; i++) {
            if (this.users[i].email == email && this.users[i].password == pass) {

                localStorage.setItem("user", JSON.stringify(this.users[i]));

                if (this.users[i].userRole == "admin") {
                    window.location.href = "admin.html";
                }
                else {
                    window.location.href = "account.html";
                }
                return;
            }
        }
        document.querySelector("#loginHint").style.display = "block";
    }

    registration(name, email, password, phone) {
        for (let i = 0; i < this.users.length; i++) {
            if (this.users[i].email == email) {
                document.querySelector("#regHint").style.display = "block";
                return;
            }
        }

        let client = new Client(name, email, password, phone);
        client.userId = this.users.length + 1;
        document.querySelector("#regHint").style.display = "none";
        this.users.push(client);
        localStorage.setItem("users", JSON.stringify(this.users));
        localStorage.setItem("user", JSON.stringify(client));
        window.location.href = "account.html";
    }

    exit() {
        localStorage.removeItem("user");
        window.location.href = "login.html";
    }

    showPersonalInfo() {
        let user = this.checkUser();

        if (user == null) {
            window.location.href = "login.html";
            return;
        }

        document.querySelector("#profileName").value = user.name;
        document.querySelector("#profileEmail").value = user.email;
        document.querySelector("#profilePhone").value = user.phone;
        document.querySelector("#welcomeName").textContent = user.name;
    }


}

class User {
    userId;
    userRole;
    name;
    email;
    password;

    constructor(name, email, password) {
        this.name = name;
        this.email = email;
        this.password = password;
    }
}

class Admin extends User {
    userRole = "admin";

    constructor(name, email, password) {
        super(name, email, password);
    }


    showProduct(products) {
        if (products == null) {
            products = JSON.parse(localStorage.getItem("products"));
        }
        let adminTemplate = document.querySelector("#adminProductTemplate").innerHTML;
        let adminOut = document.querySelector("#adminProductsOut");
        adminOut.innerHTML = "";
        if (products == null) {
            return;
        }

        products.forEach(product => {
            let renderedHtml = Mustache.render(adminTemplate, product);
            adminOut.insertAdjacentHTML("beforeend", renderedHtml);

            let adminEdit = adminOut.lastElementChild.querySelector(".adminEdit");
            let adminDelete = adminOut.lastElementChild.querySelector(".adminDelete");
            let row = adminOut.lastElementChild;
            adminOut.lastElementChild.querySelector(".adminAvailable").checked = product.available;

            adminEdit.addEventListener("click", () => {
                if (confirm("Are you sure you want Edit this product?")) {
                    this.changeProduct(product.id, row);
                };
            })

            adminDelete.addEventListener("click", () => {
                if (confirm("Are you sure you want Delete this product?")) {
                    this.deleteProduct(product.id);
                };
            })

        });

    }


    addProduct() {
        let productId = JSON.parse(localStorage.getItem("products")).length + 1;
        let template = document.querySelector("#adminProductTemplate").innerHTML;
        let out = document.querySelector("#adminProductsOut");

        let product = { id: productId, title: "", price: "", image: "https://placehold.co/400x400/eeeeee/777777.png?text=No+Image+Available", available: false };
        let renderedHtml = Mustache.render(template, product);
        out.insertAdjacentHTML("afterbegin", renderedHtml);
        let row = out.firstElementChild;
        this.changeProduct(productId, row);

        let saveButton = row.querySelector(".adminEdit");
        let cancelButton = row.querySelector(".adminDelete");

        cancelButton.textContent = "Cancel";
        cancelButton.addEventListener("click", () => this.showProduct());
        saveButton.addEventListener("click", () => {
            this.changeProduct(productId, row);
            if (row.querySelector(".adminProductName").readOnly == true) {
                this.showProduct();
            }
        })
    }

    changeProduct(productId, row) {
        let name = row.querySelector(".adminProductName");
        let price = row.querySelector(".adminProductPrice");
        let available = row.querySelector(".adminAvailable");
        let editButton = row.querySelector(".adminEdit");

        if (name.readOnly == true) {
            name.readOnly = false;
            price.readOnly = false;
            available.disabled = false;
            editButton.textContent = "Save changes"
        }
        else {
            if (name.checkValidity() == false || price.checkValidity() == false) {
                return;
            }
            name.readOnly = true;
            price.readOnly = true;
            available.disabled = true;
            editButton.textContent = "Edit"
            this.saveProduct(productId, name.value, Number(price.value), available.checked);
        }
    }

    saveProduct(productId, name, price, available) {
        let products = JSON.parse(localStorage.getItem("products"));

        for (let i = 0; i < products.length; i++) {
            if (products[i].id == productId) {
                products[i].title = name;
                products[i].price = price;
                products[i].available = available;
                localStorage.setItem("products", JSON.stringify(products));
                return;
            }
        }
        let product = { id: productId, title: name, price: price, image: "https://placehold.co/400x400/eeeeee/777777.png?text=No+Image+Available", available: available };
        products.push(product);
        localStorage.setItem("products", JSON.stringify(products));
    }

    deleteProduct(productId) {
        let products = JSON.parse(localStorage.getItem("products"));

        for (let i = 0; i < products.length; i++) {
            if (products[i].id == productId) {
                products.splice(i, 1);
                localStorage.setItem("products", JSON.stringify(products));
                this.showProduct();
                return;
            }
        }
    }

    searchProduct(productValue) {
        let products = JSON.parse(localStorage.getItem("products"));
        let search = new SearchService();

        if (productValue.length < 2) {
            this.showProduct();
        }
        else {
            this.showProduct(search.findProducts(productValue, products));
        }
    }

    showClients(clients) {
        if (clients == null) {
            clients = auth.users;
        }
        let clientsTemplate = document.querySelector("#adminClientTemplate").innerHTML;
        let adminOut = document.querySelector("#adminClientsOut");
        adminOut.innerHTML = "";

        clients.forEach(user => {
            if (user.userRole == "client") {
                let renderedHtml = Mustache.render(clientsTemplate, user);
                adminOut.insertAdjacentHTML("beforeend", renderedHtml);
                let deleteButton = adminOut.lastElementChild.querySelector(".adminDelete");
                deleteButton.addEventListener("click", () => {
                    if (confirm("Are you sure you want to delete this customer?")) {
                        this.deleteClient(user.userId);
                    }
                })
            }

        });
    }

    deleteClient(clientId) {
        for (let i = 0; i < auth.users.length; i++) {
            if (auth.users[i].userId == clientId) {
                auth.users.splice(i, 1);
                localStorage.setItem("users", JSON.stringify(auth.users));
                this.showClients();
                return;
            }
        }
    }


    searchClient(value) {
        let clients = [];
        auth.users.forEach(user => {
            if (user.userRole == "client") {
                if (user.name.toLowerCase().includes(value.toLowerCase()) || user.email.toLowerCase().includes(value.toLowerCase()) || user.phone.includes(value)) {
                    clients.push(user);
                }
            }
        });
        this.showClients(clients);
    }

    showOrders(orders) {
        if (orders == null) {
            orders = orderService.allOrders;
        }
        let orderTemplate = document.querySelector("#adminOrderTemplate").innerHTML;
        let adminOut = document.querySelector("#adminOrdersOut");
        adminOut.innerHTML = "";

        orders.forEach(order => {
            order.customerName = "Deleted";
            auth.users.forEach(user => {
                if (user.userId == order.userId){
                    order.customerName = user.name;
                }
            });

            let renderedHtml = Mustache.render(orderTemplate, order);
            adminOut.insertAdjacentHTML("beforeend", renderedHtml);

            let status = adminOut.lastElementChild.querySelector(".adminOrderStatus");
            status.value = order.status;
            status.addEventListener("change", () => orderService.changeStatus(order.orderId, status.value));
        });
    }

}

class Client extends User {
    userRole = "client";
    phone;
    favorite = [];
    cart = [];

    constructor(name, email, password, phone) {
        super(name, email, password);
        this.phone = phone;
    }

    editProfile() {
        let editButton = document.querySelector("#editProfile");
        document.querySelector("#profileHint").style.display = "none";
        document.querySelector("#editHint").style.display = "none";
        if (profileForm.fullName.readOnly == true) {
            profileForm.fullName.readOnly = false;
            profileForm.email.readOnly = false;
            profileForm.phone.readOnly = false;
            editButton.textContent = "Save changes"
        }
        else {
            if (profileForm.checkValidity() == false) {
                document.querySelector("#profileHint").style.display = "block";
                return;
            }
            let currentEmail = profileForm.email.value;
            for (let i = 0; i < auth.users.length; i++) {
                if (auth.users[i].userId != this.userId && auth.users[i].email == currentEmail) {
                    document.querySelector("#editHint").style.display = "block";
                    return;
                }
            }
            profileForm.fullName.readOnly = true;
            profileForm.email.readOnly = true;
            profileForm.phone.readOnly = true;

            this.saveProfile(profileForm.fullName.value, profileForm.email.value, profileForm.phone.value)
            editButton.textContent = "Edit Profile";
            auth.showPersonalInfo();
        }
    }

    saveProfile(name, email, phone) {
        this.name = name;
        this.email = email;
        this.phone = phone;

        for (let i = 0; i < auth.users.length; i++) {
            if (auth.users[i].userId == this.userId) {
                auth.users[i].name = this.name;
                auth.users[i].email = this.email;
                auth.users[i].phone = this.phone;
                localStorage.setItem("users", JSON.stringify(auth.users));
                localStorage.setItem("user", JSON.stringify(auth.users[i]));
                return;
            }
        }

    }

    addFavorite(productId) {
        for (let i = 0; i < this.favorite.length; i++) {
            if (this.favorite[i] == productId) {
                this.favorite.splice(i, 1);
                this.saveFavorite()
                return false;
            }
        }
        this.favorite.push(productId);
        this.saveFavorite();
        return true;
    }

    saveFavorite() {
        for (let i = 0; i < auth.users.length; i++) {
            if (auth.users[i].userId == this.userId) {
                auth.users[i].favorite = this.favorite;
                localStorage.setItem("users", JSON.stringify(auth.users));
                localStorage.setItem("user", JSON.stringify(auth.users[i]));
                return;
            }
        }
    }

    showFavorites() {
        let products = JSON.parse(localStorage.getItem("products"));
        let favTemplate = document.querySelector("#favoriteTemplate").innerHTML;
        let favOut = document.querySelector("#favoritesOut");

        favOut.innerHTML = "";
        if (products == null) {
            return;
        }

        products.forEach(product => {
            if (this.favorite.includes(product.id)) {
                let renderedHtml = Mustache.render(favTemplate, product);
                favOut.insertAdjacentHTML("beforeend", renderedHtml);

                let favButton = favOut.lastElementChild.querySelector(".favorite");
                favButton.addEventListener("click", () => {
                    if (this.addFavorite(product.id) == true) {
                        favButton.textContent = "♥";
                        favButton.style.color = "red";
                    }
                    else {
                        favButton.textContent = "♡";
                        favButton.style.color = "black";
                    }
                });
            }
        });
    }
}

class CartItem {
    productId;
    productQuantity;

    constructor(productId, productQuantity) {
        this.productId = productId;
        this.productQuantity = productQuantity;
    }
}

class Cart {
    cartItems = [];
    orderItems = [];
    orderTotal = 0;

    constructor() {
        let user = auth.checkUser();
        if (user != null && user.cart != null) {
            this.cartItems = user.cart;
        }
    }
    addProductToCart(productId, productQuantity) {
        for (let i = 0; i < this.cartItems.length; i++) {
            if (this.cartItems[i].productId == productId) {
                this.cartItems[i].productQuantity += productQuantity;
                this.saveCart();
                return;
            }
        }
        let cartItem = new CartItem(productId, productQuantity);
        this.cartItems.push(cartItem);
        this.saveCart();
    }

    removeProductFromCart(productId) {
        for (let i = 0; i < this.cartItems.length; i++) {
            if (this.cartItems[i].productId == productId) {
                this.cartItems.splice(i, 1);
                this.saveCart();
                return;
            }
        }
    }

    saveCart() {
        let user = auth.checkUser();
        for (let i = 0; i < auth.users.length; i++) {
            if (auth.users[i].userId == user.userId) {
                auth.users[i].cart = this.cartItems;
                localStorage.setItem("users", JSON.stringify(auth.users));
                localStorage.setItem("user", JSON.stringify(auth.users[i]));
                return;
            }
        }
    }

    showCart() {
        let cartTemplate = document.querySelector("#cartTemplate").innerHTML;
        let cartOut = document.querySelector("#cartOut");
        let cartTotal = document.querySelector("#cartTotal");
        let cartSubTotal = document.querySelector("#cartSubtotal");
        let total = 0;
        let delivery = 20;
        this.orderItems = [];

        document.querySelector("#cartCount").textContent = this.cartItems.length;

        let products = JSON.parse(localStorage.getItem("products"));
        cartOut.innerHTML = "";
        this.cartItems.forEach(item => {
            products.forEach(product => {

                if (item.productId == product.id) {
                    let cartProduct = {
                        image: product.image,
                        title: product.title,
                        price: product.price,
                        quantity: item.productQuantity,
                        total: product.price * item.productQuantity
                    };
                    cartProduct.productId = product.id;
                    this.orderItems.push(cartProduct);
                    let renderedHtml = Mustache.render(cartTemplate, cartProduct);
                    cartOut.insertAdjacentHTML("beforeend", renderedHtml);

                    let cartDecButton = cartOut.lastElementChild.querySelector(".decreaseQuantity");
                    let cartIncButton = cartOut.lastElementChild.querySelector(".increaseQuantity");
                    let cartRemoveButton = cartOut.lastElementChild.querySelector(".removeFromCart");
                    total += cartProduct.total;

                    this.orderTotal = total + delivery;
                    cartSubTotal.textContent = "£" + total.toFixed(2);
                    cartTotal.textContent = "£" + this.orderTotal.toFixed(2);
                    cartDecButton.addEventListener("click", () => {
                        if (item.productQuantity > 1) {
                            this.addProductToCart(product.id, -1);
                            this.showCart();
                        }
                    });

                    cartIncButton.addEventListener("click", () => {
                        this.addProductToCart(product.id, 1);
                        this.showCart();
                    });

                    cartRemoveButton.addEventListener("click", () => {
                        this.removeProductFromCart(product.id);
                        this.showCart();
                    });
                }
            })
        });
    }

    clearCart() {
        this.cartItems = [];
        this.saveCart();
        this.showCart();
    }

    makeOrder() {
        let orderButton = document.querySelector("#checkoutButton");
        let checkoutDiv = document.querySelector("#checkoutModal");
        let checkoutForm = document.querySelector("#checkoutForm");

        orderButton.addEventListener("click", () => {
            if (this.cartItems.length > 0) {
                checkoutDiv.style.display = "flex";
                document.querySelector("#checkoutTotal").textContent = document.querySelector("#cartTotal").textContent;
            }
        });
        document.querySelector("#closeCheckout").addEventListener("click", () => {
            checkoutDiv.style.display = "none";
        })

        checkoutForm.addEventListener("submit", (e) => {
            e.preventDefault();
            let user = auth.checkUser();
            let order = new Order(user.userId, this.orderItems, this.orderTotal.toFixed(2), checkoutForm.address.value, checkoutForm.comment.value);

            orderService.addOrder(order);
            this.clearCart();
            window.location.href = "account.html";
        })
    }


}

class Order {
    orderId;
    userId;
    items;
    total;
    address;
    comment;
    date;
    status = "Pending";

    constructor(userId, items, total, address, comment) {
        this.userId = userId;
        this.items = items;
        this.total = total;
        this.address = address;
        this.comment = comment;
    }
}

class OrderService {
    allOrders = [];

    constructor() {
        let orders = JSON.parse(localStorage.getItem("orders"));
        if (orders != null) {
            this.allOrders = orders;
        }
    }
    addOrder(order) {
        order.orderId = this.allOrders.length + 1;
        order.date = new Date().toLocaleDateString();
        this.allOrders.push(order);
        this.saveOrder();
    };

    saveOrder() {
        localStorage.setItem("orders", JSON.stringify(this.allOrders));
    }

    showUserOrder(userId) {
        let orderTemplate = document.querySelector("#orderTemplate").innerHTML;
        let recentOrders = document.querySelector("#recentOrdersOut");
        let myOrders = document.querySelector("#ordersOut");
        let counter = 0;
        recentOrders.innerHTML = "";
        myOrders.innerHTML = "";
        for (let i = this.allOrders.length - 1; i >= 0; i--) {
            let order = this.allOrders[i];

            if (order.userId == userId) {
                let renderedHtml = Mustache.render(orderTemplate, order);
                myOrders.insertAdjacentHTML("beforeend", renderedHtml);
                if (counter < 3) {
                    recentOrders.insertAdjacentHTML("beforeend", renderedHtml);
                    counter++;
                }
            }
        }
    }

    showAllOrder() {
        return;
    }

    changeStatus(orderId, status) {
        this.allOrders.forEach(order => {
            if (order.orderId == orderId) {
                order.status = status;
                this.saveOrder();
                return;
            }
        })
    }
}

let auth = new AuthService;
let cart = new Cart;
let orderService = new OrderService;

let loginForm = document.querySelector("#loginForm");
let regForm = document.querySelector("#registrationForm");
let profileForm = document.querySelector("#profileForm");

auth.checkCurrentUser();

if (regForm != null) {
    regForm.addEventListener("submit", function (e) {
        e.preventDefault();

        let name = regForm.fullName.value;
        let email = regForm.email.value;
        let phone = regForm.phone.value;
        let pass = regForm.password.value;
        let confirmPass = regForm.confirmPassword.value;
        if (confirmPass == pass) {
            auth.registration(name, email, pass, phone);
        }
    })
}

if (loginForm != null) {
    loginForm.addEventListener("submit", function (e) {
        e.preventDefault();

        let email = loginForm.email.value;
        let pass = loginForm.password.value;
        auth.authorize(email, pass);
    })
}

if (profileForm != null) {

    let user = auth.checkUser();
    if (user == null) {
        window.location.href = "login.html";
    }
    else if (user.userRole == "admin") {
        window.location.href = "admin.html"
    }
    else {
        auth.showPersonalInfo();
        document.querySelector("#exitButton").addEventListener("click", () => auth.exit());

        let client = new Client(user.name, user.email, user.password, user.phone)
        client.userId = user.userId;
        client.favorite = user.favorite;

        client.showFavorites();

        document.querySelector("#editProfile").addEventListener("click", () => client.editProfile());
        document.querySelector("#favoritesTab").addEventListener("change", () => client.showFavorites());
        orderService.showUserOrder(user.userId);
    }
}

if (document.querySelector("#cartOut") != null) {
    cart.showCart();
    cart.makeOrder();
    document.querySelector("#clearCart").addEventListener("click", () => cart.clearCart());
}

if (document.querySelector("#adminPanel") != null) {
    let user = auth.checkUser();
    if (user == null) {
        window.location.href = "login.html";
    }
    else if (user.userRole != "admin") {
        window.location.href = "account.html"
    }
    else {
        let admin = new Admin(user.name, user.email, user.password);
        admin.userId = user.userId
        let productSearch = document.querySelector("#adminProductSearch");
        let clientSearch = document.querySelector("#adminClientSearch");
        admin.showProduct();
        admin.showClients();
        admin.showOrders();
        document.querySelector("#addProductButton").addEventListener("click", () => admin.addProduct())
        document.querySelector("#adminExit").addEventListener("click", () => auth.exit());
        productSearch.addEventListener("input", () => admin.searchProduct(productSearch.value));
        clientSearch.addEventListener("input", () => admin.searchClient(clientSearch.value));
    }
}
