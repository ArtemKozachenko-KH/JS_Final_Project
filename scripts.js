class CatalogService {
    productsList = [];
    currentProducts = [];
    availableProducts = [];

    renderProducts(list) {
        list.products.forEach(item => {
            let product = {
                id: item.id,
                title: item.title,
                description: item.body_html,
                image: "",
                price: item.variants[0].price,
                available: item.variants[0].available,
                tags: []
            }
            if (item.images.length == 0) {
                product.image = "https://placehold.co/400x400/eeeeee/777777.png?text=No+Image+Available";
            }
            else {
                product.image = item.images[0].src;
            }
            if (item.tags.length == 0) {
                product.tags = ["Uncategorized"];
            }
            else {
                item.tags.forEach(tag => {
                    product.tags.push(tag);
                })
            }
            this.productsList.push(product);
        })
    }

    renderCatalog(list) {
        this.currentProducts = list;
        this.availableProducts = [];
        output.innerHTML = "";

        if (inStockButton.checked) {
            list.forEach(product => {
                if (product.available == true) {
                    this.availableProducts.push(product);
                }
            })
            list = this.availableProducts;

        }

        list = sort.sortProducts(list, sortInput.value);
        let currentUser = auth.checkUser();
        list.forEach(product => {
            let renderedHtml = Mustache.render(catalogTemplate, product);
            output.insertAdjacentHTML("beforeend", renderedHtml);

            let favoriteButton = output.lastElementChild.querySelector(".favorite");
            if (this.checkFavorite(currentUser, product.id)) {
                favoriteButton.textContent = "♥";
                favoriteButton.style.color = "red";
            }
            favoriteButton.addEventListener("click", function () {
                let user = auth.checkUser();
                if (user == null) {
                    window.location.href = "login.html";
                }
                else if (user.userRole == "client") {
                    let client = new Client(user.name, user.email, user.password, user.phone)
                    client.userId = user.userId;
                    client.favorite = user.favorite;

                    if (client.addFavorite(product.id) == true) {
                        favoriteButton.textContent = "♥";
                        favoriteButton.style.color = "red";
                    }
                    else {
                        favoriteButton.textContent = "♡";
                        favoriteButton.style.color = "black";
                    }
                }
            })



            let cartButton = output.lastElementChild.querySelector(".addToCart");
            let quantityInput = output.lastElementChild.querySelector(".productQuantity");
            cartButton.addEventListener("click", function () {
                let user = auth.checkUser();
                if (user == null) {
                    window.location.href = "login.html";
                }
                else if (user.userRole == "client") {
                    let quantity = Number(quantityInput.value);
                    if (quantity > 0 && quantityInput.checkValidity()) {
                        cart.addProductToCart(product.id, quantity);
                    }
                    cartButton.textContent = "✓";
                }
            })
            output.lastElementChild.lastElementChild.appendChild(this.checkAvailable(product));
        });
    };

    saveProduct() {
        localStorage.setItem("products", JSON.stringify(this.productsList));
    }

    checkAvailable(product_) {
        let li = document.createElement("li");
        li.className = "available";
        if (product_.available == false) {
            li.textContent = "Out of Stock";
            li.style.color = "red";
        }
        else {
            li.textContent = "In Stock";
            li.style.color = "green";
        }
        return li;
    }

    async checkCatalog() {
        let localProducts = JSON.parse(localStorage.getItem("products"));
        if (localProducts == null) {
            return fetch("https://www.carvers.co.uk/collections/building-materials-1/products.json?limit=250&page=1")
                .then(response => response.json())
                .then(json => this.renderProducts(json))
                .then(() => this.renderCatalog(this.productsList))
                .then(() => this.saveProduct())
        }
        else {
            this.productsList = localProducts;
            this.renderCatalog(this.productsList);
        }
    }

    getProductListById(productId) {
        let catProductsList = []
        let j = 0;
        for (let i = 0; i < this.productsList.length; i++) {
            if (this.productsList[i].id == productId[j]) {
                catProductsList.push(this.productsList[i]);
                j++;
            }
        }
        return catProductsList;
    }

    checkFavorite(user, productId) {
        if (user != null && user.userRole == "client") {
            for (let i = 0; i < user.favorite.length; i++) {
                if (user.favorite[i] == productId) {
                    return true;
                }
            }
        }
        return false;
    }
}


class CategoryService {
    categoryList = [];


    renderCategory(list) {
        list.collections.forEach(item => {
            let category = {
                id: item.id,
                title: item.title,
                productsId: [],
                productQuantity: 0
            }
            this.categoryList.push(category);
        })
    }

    saveCategory() {
        localStorage.setItem("category", JSON.stringify(this.categoryList));
    }

    sortProduct(products) {
        this.categoryList.forEach(category => {
            products.forEach(product => {
                product.tags.forEach(tag => {
                    if (category.title == tag) {
                        category.productsId.push(product.id)
                        category.productQuantity++;
                    }
                })
            })
        })
    }

    async checkCategory() {
        let localCategory = JSON.parse(localStorage.getItem("category"));
        if (localCategory == null) {
            return fetch("https://www.carvers.co.uk/collections.json?limit=250")
                .then(response => response.json())
                .then(json => this.renderCategory(json))
                .then(() => this.sortProduct(catalog.productsList))
                .then(() => this.renderCategoryOut())
                .then(() => this.saveCategory())
        }
        else {
            this.categoryList = localCategory;
            this.renderCategoryOut();
        }
    }

    renderCategoryOut() {
        catOutput.innerHTML = "";


        let allProducts = document.createElement("button");
        allProducts.className = "categoryButton-active";
        allProducts.textContent = `All Products ${catalog.productsList.length}`
        allProducts.addEventListener("click", () => {
            this.activeCategory(allProducts)
            catalog.renderCatalog(catalog.productsList)
        })
        catOutput.appendChild(allProducts);

        this.categoryList.forEach(category => {
            if (category.productQuantity >= 5) {
                let renderedHtml = Mustache.render(categoryTemplate, category);
                catOutput.insertAdjacentHTML("beforeend", renderedHtml);
                document.getElementById(category.id).addEventListener("click", () => {
                    this.activeCategory(document.getElementById(category.id));
                    catalog.renderCatalog(catalog.getProductListById(category.productsId));
                })
            }
        });
    };

    activeCategory(button) {
        let activeButton = document.querySelector(".categoryButton-active");

        if (activeButton != null) {
            activeButton.className = "categoryButton";
        }
        button.className = "categoryButton-active";
    }



}

class SearchService {
    findedProducts = [];

    findProducts(text) {
        this.findedProducts = [];
        if (text.length >= 3) {

            for (let i = 0; i < catalog.productsList.length; i++) {
                if (catalog.productsList[i].title.toLowerCase().includes(text.toLowerCase())) {
                    this.findedProducts.push(catalog.productsList[i])
                }
            }
            return this.findedProducts;
        }
        return [];
    }

    showSearchProducts(listProducts) {
        searchOutput.innerHTML = "";

        for (let i = 0; i < listProducts.length; i++) {
            if (i == 5) {
                break;
            }
            let renderedHtml = Mustache.render(searchTemplate, listProducts[i]);
            searchOutput.insertAdjacentHTML("beforeend", renderedHtml);
        }
        if (listProducts.length > 0) {
            searchOutput.appendChild(showResult);
            showResult.innerHTML = `<h2>Show All Results (${listProducts.length})</h2>`;
        }

    }
}

class SortService {

    sortProducts(products, sortType) {
        let list = products.slice();
        if (sortType == "default") {
            return list;
        }

        for (let i = 0; i < list.length - 1; i++) {
            for (let j = 0; j < list.length - 1 - i; j++) {

                if (sortType == "priceLTH") {
                    if (Number(list[j].price) > Number(list[j + 1].price)) {
                        let temp = list[j];
                        list[j] = list[j + 1];
                        list[j + 1] = temp;
                    }
                }

                if (sortType == "priceHTL") {
                    if (Number(list[j].price) < Number(list[j + 1].price)) {
                        let temp = list[j];
                        list[j] = list[j + 1];
                        list[j + 1] = temp;
                    }
                }

                if (sortType == "titleAZ") {
                    if (list[j].title.toLowerCase() > list[j + 1].title.toLowerCase()) {
                        let temp = list[j];
                        list[j] = list[j + 1];
                        list[j + 1] = temp;
                    }
                }


                if (sortType == "titleZA") {
                    if (list[j].title.toLowerCase() < list[j + 1].title.toLowerCase()) {
                        let temp = list[j];
                        list[j] = list[j + 1];
                        list[j + 1] = temp;
                    }
                }
            }
        }
        return list;
    }
}


let catalogTemplate = document.querySelector("#catalogTemplate").innerHTML;
let categoryTemplate = document.querySelector("#categoryTemplate").innerHTML;
let searchTemplate = document.querySelector("#searchTemplate").innerHTML;

let output = document.querySelector("#catalog");
let catOutput = document.querySelector("#categoryOut");
let searchInput = document.querySelector("#search");
let searchOutput = document.querySelector("#searchOut");
let sortInput = document.querySelector("#sortSelector");
let gridButton = document.querySelector("#gridButton");
let inStockButton = document.querySelector("#inStock");

let catalog = new CatalogService;
let category = new CategoryService;
let search = new SearchService;
let sort = new SortService;

let showResult = document.createElement("button");
showResult.className = "showResult";


catalog.checkCatalog()
    .then(() => category.checkCategory());

searchInput.addEventListener("input", () => search.showSearchProducts(search.findProducts(searchInput.value)))

showResult.addEventListener("click", () => {
    catalog.renderCatalog(search.findedProducts);
    searchOutput.innerHTML = "";
});

searchInput.addEventListener("keydown", function (event) {
    if (event.key == "Enter" && search.findedProducts.length > 0) {
        catalog.renderCatalog(search.findedProducts);
        searchOutput.innerHTML = "";
    }
});

sortInput.addEventListener("change", () => {
    catalog.renderCatalog(catalog.currentProducts)
})

gridButton.addEventListener("click", function () {
    if (output.className == "list") {
        output.className = "";
        gridButton.firstElementChild.src = "img/list.svg";
    }
    else {
        output.className = "list";
        gridButton.firstElementChild.src = "img/grid.svg";
    }
})

inStockButton.addEventListener("click", function () {
    catalog.renderCatalog(catalog.currentProducts);
})


