class CatalogService {
    productsList = [];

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
        output.innerHTML = "";

        list.forEach(product => {
            let renderedHtml = Mustache.render(template, product);
            output.insertAdjacentHTML("beforeend", renderedHtml);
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
        let j=0;
        for (let i = 0; i < this.productsList.length; i++) {
            if (this.productsList[i].id == productId[j]) {
                catProductsList.push(this.productsList[i]);
                j++;
            }
        }
        return catProductsList;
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

        this.categoryList.forEach(category => {
            if (category.productQuantity > 0) {
                let renderedHtml = Mustache.render(catTemplate, category);
                catOutput.insertAdjacentHTML("beforeend", renderedHtml);
            }
        });
    };

    getCategoryProductsId(categoryId) {
        for (let i = 0; i < this.categoryList.length; i++) {
            if (this.categoryList[i].id == categoryId) {
                return this.categoryList[i].productsId;
            }
        }
    }

}







let template = document.querySelector("#template").innerHTML;
let catTemplate = document.querySelector("#cat-template").innerHTML;
let output = document.querySelector("#catalog");
let catOutput = document.querySelector("#cat-output");
let catalog = new CatalogService;
let category = new CategoryService;

catalog.checkCatalog()
    .then(() => category.checkCategory());

catOutput.addEventListener("change", () => catalog.renderCatalog(catalog.getProductListById(category.getCategoryProductsId(catOutput.value))))