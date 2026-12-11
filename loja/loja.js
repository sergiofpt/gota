(function () {
  var LOJA = window.LOJA || [];
  var DESTAQUES = [11162088913, 11161220676, 11150834846, 11044580726];
  var MARCAS_GENERICAS = {
    accessories: 1, inconnu: 1, "no logo": 1, "no label": 1,
    universal: 1, art: 1, religion: 1, dragon: 1, stickers: 1
  };
  var CART_KEY = "objecthouse-cart";
  var porId = new Map(LOJA.map(function (item) { return [item.id, item]; }));
  var cart = [];
  try {
    JSON.parse(localStorage.getItem(CART_KEY) || "[]").forEach(function (line) {
      if (porId.has(line.id) && line.qty > 0) cart.push({ id: line.id, qty: Math.min(99, line.qty) });
    });
  } catch (e) { cart = []; }

  var pesquisa = document.getElementById("pesquisa");
  var filtro = document.getElementById("filtro-categoria");
  var ordenar = document.getElementById("ordenar");
  var catalogo = document.getElementById("catalogo");
  var vitrine = document.getElementById("vitrine");
  var vazio = document.getElementById("vazio");
  var contagem = document.getElementById("contagem");
  var rodape = document.getElementById("rodape-contagem");
  var nCart = document.getElementById("n-cart");
  var cartDialog = document.getElementById("cart");
  var cartBody = document.getElementById("cart-body");
  var ficha = document.getElementById("ficha");
  var fichaCorpo = document.getElementById("ficha-corpo");
  var checkout = document.getElementById("checkout");
  var formWrap = document.getElementById("checkout-form-wrap");
  var review = document.getElementById("checkout-review");
  var done = document.getElementById("checkout-done");
  var fotoAtual = 0;
  var fichaId = null;
  var fichaQty = 1;
  var delivery = null;

  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function euros(cents) {
    return "€" + (cents / 100).toFixed(2);
  }
  function marcaDe(item) {
    var m = (item.marca || "").trim();
    if (!m || MARCAS_GENERICAS[m.toLowerCase()]) return "";
    return m;
  }
  function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    nCart.textContent = String(cart.reduce(function (n, line) { return n + line.qty; }, 0));
  }
  function lineCents(line) {
    return porId.get(line.id).cents * line.qty;
  }
  function totalCents() {
    return cart.reduce(function (n, line) { return n + lineCents(line); }, 0);
  }

  var vistas = {};
  var categorias = [];
  LOJA.forEach(function (item) {
    if (!vistas[item.categoria]) {
      vistas[item.categoria] = 1;
      categorias.push(item.categoria);
    }
  });
  categorias.sort(function (a, b) { return a.localeCompare(b, "en"); });
  categorias.forEach(function (nome) {
    var n = LOJA.filter(function (item) { return item.categoria === nome; }).length;
    var opt = document.createElement("option");
    opt.value = nome;
    opt.textContent = nome + " (" + n + ")";
    filtro.appendChild(opt);
  });

  function downloads(item) {
    return item.fotos.map(function (ficheiro) {
      return '<a class="dl" href="img-alta/' + esc(ficheiro) + '" download="' + esc(ficheiro) + '">download image</a>';
    }).join("");
  }

  function cartao(item, grande) {
    var extra = item.fotos.length > 1 ? '<span class="nfotos">' + item.fotos.length + " photos</span>" : "";
    var links = grande ? "" : '<div class="downloads">' + downloads(item) + "</div>";
    return '<article class="peca" data-id="' + item.id + '">' +
      '<button class="peca-abrir" type="button" data-abrir="' + item.id + '">' +
      extra +
      '<img src="img/' + item.id + '.jpeg" alt="' + esc(item.nome) + '"' + (grande ? "" : ' loading="lazy"') + ">" +
      '<span class="meta"><span class="peca-cat">' + esc(item.categoria) + "</span>" +
      '<span class="peca-nome">' + esc(item.nome) + "</span></span>" +
      '<span class="peca-preco">' + euros(item.cents) + "</span>" +
      "</button>" +
      '<div class="card-actions"><button class="btn-add" type="button" data-add="' + item.id + '" data-q="1">Add to cart</button></div>' +
      links +
      "</article>";
  }

  function listaVisivel() {
    var q = norm(pesquisa.value.trim());
    var cat = filtro.value;
    return LOJA.filter(function (item) {
      if (cat && item.categoria !== cat) return false;
      if (!q) return true;
      return norm(item.nome).indexOf(q) !== -1 || norm(item.categoria).indexOf(q) !== -1;
    });
  }

  function ordenarItens(items) {
    var modo = ordenar.value;
    var copia = items.slice();
    if (modo === "preco-asc") copia.sort(function (a, b) { return a.cents - b.cents || a.ordem - b.ordem; });
    else if (modo === "preco-desc") copia.sort(function (a, b) { return b.cents - a.cents || a.ordem - b.ordem; });
    else if (modo === "nome") copia.sort(function (a, b) { return a.nome.localeCompare(b.nome, "en"); });
    else copia.sort(function (a, b) { return a.ordem - b.ordem; });
    return copia;
  }

  function render() {
    var items = listaVisivel();
    var grupos = new Map();
    items.forEach(function (item) {
      if (!grupos.has(item.categoria)) grupos.set(item.categoria, []);
      grupos.get(item.categoria).push(item);
    });
    var nomes = Array.from(grupos.keys()).sort(function (a, b) { return a.localeCompare(b, "en"); });
    catalogo.innerHTML = nomes.map(function (nome) {
      var grupo = ordenarItens(grupos.get(nome));
      return '<section class="categoria" data-categoria="' + esc(nome) + '">' +
        "<h2>" + esc(nome) + ' <span class="n">' + grupo.length + "</span></h2>" +
        '<div class="grelha">' + grupo.map(function (item) { return cartao(item, false); }).join("") + "</div>" +
        "</section>";
    }).join("");
    contagem.textContent = String(items.length);
    rodape.textContent = items.length + (items.length === 1 ? " piece" : " pieces");
    vazio.hidden = items.length !== 0;
    vitrine.hidden = Boolean(pesquisa.value.trim() || filtro.value);
  }

  function miniatura(item, indice) {
    return '<button class="mini" type="button" data-foto="' + indice + '" aria-current="' + (indice === fotoAtual ? "true" : "false") + '">' +
      '<img src="img-alta/' + esc(item.fotos[indice]) + '" alt="">' +
      "</button>";
  }

  function preencherFicha() {
    var item = porId.get(fichaId);
    if (!item) return;
    var marca = marcaDe(item);
    fichaCorpo.innerHTML =
      '<div class="ficha">' +
      '<div class="ficha-fotos">' +
      '<img class="ficha-foto" src="img-alta/' + esc(item.fotos[fotoAtual]) + '" alt="' + esc(item.nome) + '">' +
      (item.fotos.length > 1 ? '<div class="miniaturas">' + item.fotos.map(function (_, i) { return miniatura(item, i); }).join("") + "</div>" : "") +
      "</div>" +
      '<div class="ficha-info">' +
      '<button class="fechar" type="button" data-fechar aria-label="Close">×</button>' +
      '<p class="ficha-cat">' + esc(item.categoria) + "</p>" +
      '<h2 id="ficha-nome">' + esc(item.nome) + "</h2>" +
      '<p class="ficha-preco">' + euros(item.cents) + "</p>" +
      '<p class="ficha-estado">' + esc(item.estado) + (marca ? " · " + esc(marca) : "") + "</p>" +
      '<div class="qty" aria-label="Quantity">' +
      '<button type="button" data-qtd="-1" aria-label="Decrease quantity">−</button>' +
      '<span id="ficha-qty">' + fichaQty + "</span>" +
      '<button type="button" data-qtd="1" aria-label="Increase quantity">+</button>' +
      "</div>" +
      '<button class="btn-primary" type="button" data-add="' + item.id + '" data-from="ficha">Add to cart</button>' +
      '<div class="ficha-downloads">' + downloads(item) + "</div>" +
      "</div></div>";
  }

  function abrir(id) {
    fichaId = id;
    fotoAtual = 0;
    fichaQty = 1;
    preencherFicha();
    if (!ficha.open) ficha.showModal();
  }

  function addToCart(id, qty) {
    qty = Math.max(1, Math.min(99, qty));
    var line = cart.filter(function (item) { return item.id === id; })[0];
    if (line) line.qty = Math.min(99, line.qty + qty);
    else cart.push({ id: id, qty: qty });
    saveCart();
  }

  function setQty(id, qty) {
    var line = cart.filter(function (item) { return item.id === id; })[0];
    if (!line) return;
    if (qty < 1) cart = cart.filter(function (item) { return item.id !== id; });
    else line.qty = Math.min(99, qty);
    saveCart();
    renderCart();
  }

  function renderCart() {
    if (!cart.length) {
      cartBody.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
      return;
    }
    var lines = cart.map(function (line) {
      var item = porId.get(line.id);
      return '<article class="cart-line">' +
        '<img src="img/' + item.id + '.jpeg" alt="">' +
        '<div><strong>' + esc(item.nome) + "</strong><span>" + euros(item.cents) + "</span>" +
        '<div class="qty">' +
        '<button type="button" data-cart-q="-1" data-id="' + item.id + '" aria-label="Decrease quantity">−</button>' +
        "<span>" + line.qty + "</span>" +
        '<button type="button" data-cart-q="1" data-id="' + item.id + '" aria-label="Increase quantity">+</button>' +
        "</div>" +
        '<button type="button" class="linkish" data-remove="' + item.id + '">Remove</button></div>' +
        "<b>" + euros(lineCents(line)) + "</b>" +
        "</article>";
    }).join("");
    cartBody.innerHTML = lines +
      '<p class="cart-total"><span>Total</span><b>' + euros(totalCents()) + "</b></p>" +
      '<button type="button" class="btn-primary" id="go-checkout">Checkout</button>';
  }

  function openCart() {
    renderCart();
    if (!cartDialog.open) cartDialog.showModal();
  }

  function orderHtml(code) {
    var lines = cart.map(function (line) {
      var item = porId.get(line.id);
      return "<li><span>" + line.qty + " × " + esc(item.nome) + "</span><b>" + euros(lineCents(line)) + "</b></li>";
    }).join("");
    return (code ? "<p class=\"order-code\">" + esc(code) + "</p>" : "") +
      "<ul class=\"order-lines\">" + lines + "</ul>" +
      '<p class="cart-total"><span>Total</span><b>' + euros(totalCents()) + "</b></p>" +
      "<p class=\"order-address\">" + esc(delivery.fullName) + "<br>" +
      esc(delivery.address) + "<br>" + esc(delivery.postal) + " " + esc(delivery.city) + "<br>" +
      esc(delivery.country) + "</p>";
  }

  function showCheckout(step) {
    document.body.classList.add("checking-out");
    checkout.hidden = false;
    formWrap.hidden = step !== "form";
    review.hidden = step !== "review";
    done.hidden = step !== "done";
    checkout.scrollIntoView();
    if (cartDialog.open) cartDialog.close();
    if (ficha.open) ficha.close();
  }

  function hideCheckout() {
    document.body.classList.remove("checking-out");
    checkout.hidden = true;
  }

  function guardarFicheiro(link) {
    var name = link.getAttribute("download") || "image.jpeg";
    fetch(link.getAttribute("href")).then(function (res) {
      if (!res.ok) throw new Error("download");
      return res.blob();
    }).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    });
  }

  document.getElementById("form-pesquisa").addEventListener("submit", function (event) {
    event.preventDefault();
  });
  pesquisa.addEventListener("input", render);
  filtro.addEventListener("change", render);
  ordenar.addEventListener("change", render);
  document.getElementById("btn-cart").addEventListener("click", openCart);
  cartDialog.addEventListener("click", function (event) {
    if (event.target === cartDialog) cartDialog.close();
  });
  ficha.addEventListener("click", function (event) {
    if (event.target === ficha) ficha.close();
  });
  ficha.addEventListener("close", function () { fichaId = null; });

  document.getElementById("checkout-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(event.target);
    delivery = {
      fullName: String(data.get("fullName") || "").trim(),
      address: String(data.get("address") || "").trim(),
      city: String(data.get("city") || "").trim(),
      postal: String(data.get("postal") || "").trim(),
      country: String(data.get("country") || "").trim()
    };
    document.getElementById("review-body").innerHTML = orderHtml("");
    showCheckout("review");
  });
  document.getElementById("review-back").addEventListener("click", function () { showCheckout("form"); });
  document.getElementById("checkout-back").addEventListener("click", hideCheckout);
  document.getElementById("done-back").addEventListener("click", hideCheckout);
  document.getElementById("place-order").addEventListener("click", function () {
    if (!cart.length || !delivery) return;
    var code = "OH-" + String(Date.now()).slice(-6);
    document.getElementById("done-title").textContent = "Order " + code;
    document.getElementById("done-body").innerHTML = orderHtml(code);
    cart = [];
    saveCart();
    showCheckout("done");
  });

  document.addEventListener("click", function (event) {
    var dl = event.target.closest("a.dl");
    if (dl) {
      event.preventDefault();
      guardarFicheiro(dl);
      return;
    }
    var mini = event.target.closest(".mini");
    if (mini && fichaId) {
      fotoAtual = Number(mini.getAttribute("data-foto"));
      preencherFicha();
      return;
    }
    var qtd = event.target.closest("[data-qtd]");
    if (qtd && fichaId) {
      fichaQty = Math.max(1, Math.min(99, fichaQty + Number(qtd.getAttribute("data-qtd"))));
      document.getElementById("ficha-qty").textContent = String(fichaQty);
      return;
    }
    var add = event.target.closest("[data-add]");
    if (add) {
      var qty = add.getAttribute("data-from") === "ficha" ? fichaQty : 1;
      addToCart(Number(add.getAttribute("data-add")), qty);
      if (add.getAttribute("data-from") === "ficha") {
        if (ficha.open) ficha.close();
        openCart();
      }
      return;
    }
    var cartQ = event.target.closest("[data-cart-q]");
    if (cartQ) {
      var id = Number(cartQ.getAttribute("data-id"));
      var line = cart.filter(function (item) { return item.id === id; })[0];
      if (line) setQty(id, line.qty + Number(cartQ.getAttribute("data-cart-q")));
      return;
    }
    var remove = event.target.closest("[data-remove]");
    if (remove) {
      setQty(Number(remove.getAttribute("data-remove")), 0);
      return;
    }
    if (event.target.closest("#go-checkout")) {
      if (!cart.length) return;
      showCheckout("form");
      return;
    }
    if (event.target.closest("[data-fechar-cart]")) {
      cartDialog.close();
      return;
    }
    if (event.target.closest("[data-fechar]")) {
      ficha.close();
      return;
    }
    var abrirBtn = event.target.closest("[data-abrir]");
    if (abrirBtn) abrir(Number(abrirBtn.getAttribute("data-abrir")));
  });

  vitrine.innerHTML = DESTAQUES.map(function (id) { return porId.get(id); }).filter(Boolean).map(function (item) {
    return cartao(item, true);
  }).join("");
  saveCart();
  render();
})();
