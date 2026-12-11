(function () {
  var LOJA = window.LOJA || [];
  var DESTAQUES = [11162088913, 11161220676, 11150834846, 11044580726];
  var MARCAS_GENERICAS = {
    accessories: 1, inconnu: 1, "no logo": 1, "no label": 1,
    universal: 1, art: 1, religion: 1, dragon: 1, stickers: 1
  };
  var KEY = "oficina-favoritos";
  var porId = new Map(LOJA.map(function (item) { return [item.id, item]; }));
  var favs = new Set();
  try {
    JSON.parse(localStorage.getItem(KEY) || "[]").forEach(function (id) {
      if (porId.has(id)) favs.add(id);
    });
  } catch (e) { favs = new Set(); }

  var pesquisa = document.getElementById("pesquisa");
  var filtro = document.getElementById("filtro-categoria");
  var ordenar = document.getElementById("ordenar");
  var catalogo = document.getElementById("catalogo");
  var vitrine = document.getElementById("vitrine");
  var vazio = document.getElementById("vazio");
  var contagem = document.getElementById("contagem");
  var rodape = document.getElementById("rodape-contagem");
  var btnFav = document.getElementById("btn-favoritos");
  var nFav = document.getElementById("n-fav");
  var ficha = document.getElementById("ficha");
  var fichaCorpo = document.getElementById("ficha-corpo");
  var fotoAtual = 0;
  var fichaId = null;

  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function euros(cents) {
    return (cents / 100).toFixed(2).replace(".", ",") + " €";
  }
  function marcaDe(item) {
    var m = (item.marca || "").trim();
    if (!m || MARCAS_GENERICAS[m.toLowerCase()]) return "";
    return m;
  }
  function guardarFavs() {
    localStorage.setItem(KEY, JSON.stringify(Array.from(favs)));
    nFav.textContent = String(favs.size);
  }

  var categorias = [];
  var vistas = {};
  LOJA.forEach(function (item) {
    if (!vistas[item.categoria]) {
      vistas[item.categoria] = 1;
      categorias.push(item.categoria);
    }
  });
  categorias.sort(function (a, b) { return a.localeCompare(b, "pt"); });
  categorias.forEach(function (nome) {
    var n = LOJA.filter(function (item) { return item.categoria === nome; }).length;
    var opt = document.createElement("option");
    opt.value = nome;
    opt.textContent = nome + " (" + n + ")";
    filtro.appendChild(opt);
  });

  function cartao(item, grande) {
    var fotos = grande ? "" : item.fotos.map(function (ficheiro) {
      return '<a class="dl" href="img-alta/' + esc(ficheiro) + '" download="' + esc(ficheiro) + '">descarregar imagem</a>';
    }).join("");
    var extra = item.fotos.length > 1 ? '<span class="nfotos">' + item.fotos.length + " fotos</span>" : "";
    var on = favs.has(item.id);
    return '<article class="peca" data-id="' + item.id + '">' +
      '<button class="peca-abrir" type="button" data-abrir="' + item.id + '">' +
      extra +
      '<img src="img/' + item.id + '.jpeg" alt="' + esc(item.nome) + '"' + (grande ? "" : ' loading="lazy"') + ">" +
      '<span class="meta"><span class="peca-cat">' + esc(item.categoria) + "</span>" +
      '<span class="peca-nome">' + esc(item.nome) + "</span></span>" +
      '<span class="peca-preco">' + euros(item.cents) + "</span>" +
      "</button>" +
      '<button class="coracao" type="button" data-id="' + item.id + '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="Guardar nos favoritos">' + (on ? "♥" : "♡") + "</button>" +
      (fotos ? '<div class="downloads">' + fotos + "</div>" : "") +
      "</article>";
  }

  function desenharVitrine() {
    var html = DESTAQUES.map(function (id) { return porId.get(id); }).filter(Boolean).map(function (item) {
      return cartao(item, true);
    }).join("");
    vitrine.innerHTML = html;
  }

  function listaVisivel() {
    var q = norm(pesquisa.value.trim());
    var cat = filtro.value;
    var soFav = btnFav.getAttribute("aria-pressed") === "true";
    return LOJA.filter(function (item) {
      if (cat && item.categoria !== cat) return false;
      if (soFav && !favs.has(item.id)) return false;
      if (!q) return true;
      return norm(item.nome).indexOf(q) !== -1 || norm(item.categoria).indexOf(q) !== -1;
    });
  }

  function ordenarItens(items) {
    var modo = ordenar.value;
    var copia = items.slice();
    if (modo === "preco-asc") copia.sort(function (a, b) { return a.cents - b.cents || a.ordem - b.ordem; });
    else if (modo === "preco-desc") copia.sort(function (a, b) { return b.cents - a.cents || a.ordem - b.ordem; });
    else if (modo === "nome") copia.sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt"); });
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
    var nomes = Array.from(grupos.keys()).sort(function (a, b) { return a.localeCompare(b, "pt"); });
    catalogo.innerHTML = nomes.map(function (nome) {
      var grupo = ordenarItens(grupos.get(nome));
      return '<section class="categoria" data-categoria="' + esc(nome) + '">' +
        "<h2>" + esc(nome) + ' <span class="n">' + grupo.length + "</span></h2>" +
        '<div class="grelha">' + grupo.map(function (item) { return cartao(item, false); }).join("") + "</div>" +
        "</section>";
    }).join("");
    contagem.textContent = String(items.length);
    rodape.textContent = items.length + (items.length === 1 ? " artigo" : " artigos");
    vazio.hidden = items.length !== 0;
    var filtrado = Boolean(pesquisa.value.trim() || filtro.value || btnFav.getAttribute("aria-pressed") === "true");
    vitrine.hidden = filtrado;
    nFav.textContent = String(favs.size);
  }

  function pintarCoracoes(id) {
    var on = favs.has(id);
    document.querySelectorAll('.coracao[data-id="' + id + '"]').forEach(function (btn) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = on ? "♥" : "♡";
    });
    nFav.textContent = String(favs.size);
  }

  function alternarFav(id) {
    if (favs.has(id)) favs.delete(id);
    else favs.add(id);
    guardarFavs();
    if (btnFav.getAttribute("aria-pressed") === "true") render();
    else pintarCoracoes(id);
  }

  function miniatura(item, indice) {
    return '<button class="mini" type="button" data-foto="' + indice + '" aria-current="' + (indice === fotoAtual ? "true" : "false") + '">' +
      '<img src="img-alta/' + esc(item.fotos[indice]) + '" alt="">' +
      "</button>";
  }

  function preencherFicha() {
    var item = porId.get(fichaId);
    if (!item) return;
    var on = favs.has(item.id);
    var marca = marcaDe(item);
    var downloads = item.fotos.map(function (ficheiro) {
      return '<a class="dl" href="img-alta/' + esc(ficheiro) + '" download="' + esc(ficheiro) + '">descarregar imagem</a>';
    }).join("");
    fichaCorpo.innerHTML =
      '<div class="ficha">' +
      '<div class="ficha-fotos">' +
      '<img class="ficha-foto" src="img-alta/' + esc(item.fotos[fotoAtual]) + '" alt="' + esc(item.nome) + '">' +
      (item.fotos.length > 1 ? '<div class="miniaturas">' + item.fotos.map(function (_, i) { return miniatura(item, i); }).join("") + "</div>" : "") +
      "</div>" +
      '<div class="ficha-info">' +
      '<button class="fechar" type="button" data-fechar aria-label="Fechar">×</button>' +
      '<p class="ficha-cat">' + esc(item.categoria) + "</p>" +
      '<h2 id="ficha-nome">' + esc(item.nome) + "</h2>" +
      '<p class="ficha-preco">' + euros(item.cents) + "</p>" +
      '<p class="ficha-estado">' + esc(item.estado) + (marca ? " · " + esc(marca) : "") + "</p>" +
      '<a class="btn-anuncio" href="' + esc(item.url) + '" target="_blank" rel="noopener">Ver anúncio</a>' +
      '<div class="ficha-downloads">' + downloads + "</div>" +
      '<button class="coracao" type="button" data-id="' + item.id + '" aria-pressed="' + (on ? "true" : "false") + '">' + (on ? "♥ Nos favoritos" : "♡ Guardar") + "</button>" +
      "</div></div>";
  }

  function abrir(id) {
    fichaId = id;
    fotoAtual = 0;
    preencherFicha();
    if (!ficha.open) ficha.showModal();
  }

  function guardarFicheiro(link) {
    var name = link.getAttribute("download") || "foto.jpeg";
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
  btnFav.addEventListener("click", function () {
    var on = btnFav.getAttribute("aria-pressed") === "true";
    btnFav.setAttribute("aria-pressed", on ? "false" : "true");
    render();
  });
  ficha.addEventListener("click", function (event) {
    if (event.target === ficha) ficha.close();
  });
  ficha.addEventListener("close", function () { fichaId = null; });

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
    var fav = event.target.closest(".coracao");
    if (fav) {
      alternarFav(Number(fav.getAttribute("data-id")));
      if (fichaId) preencherFicha();
      return;
    }
    if (event.target.closest("[data-fechar]")) {
      ficha.close();
      return;
    }
    var abrirBtn = event.target.closest("[data-abrir]");
    if (abrirBtn) abrir(Number(abrirBtn.getAttribute("data-abrir")));
  });

  desenharVitrine();
  render();
})();
