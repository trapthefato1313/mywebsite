(function () {
  "use strict";

  /* ------------------------------------------------------------------
     0. Chuva de binarios. Puramente decorativa.

     O sitio tem de funcionar sem isto: se o JS falhar, o campo fica
     vazio e nao se ve nada. E se o sistema pedir movimento reduzido,
     nao criamos colunas nenhuma -- o CSS esconde o contentor sozinho, mas
     nem vale a pena criar elementos que ninguem vai ver.
     ------------------------------------------------------------------ */
  var campo = document.getElementById("binfield");
  var semMovimento = window.matchMedia &&
                     window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (campo && !semMovimento) {
    (function () {
      var COLUNAS = 26;
      var LINHAS = 30;
      var chars = "01";
      var frag = document.createDocumentFragment();

      function coluna() {
        var s = "";
        /* uma coluna mistura 0 e 1, com alguns espacos, para nao ficar
           um xadrez demasiado regular */
        for (var i = 0; i < LINHAS; i++) {
          s += chars.charAt(Math.random() < 0.8 ? 0 : 1);
          if (i % 7 === 3) s += " ";
          if (i % 11 === 5) s += "  ";
        }
        return s;
      }

      for (var c = 0; c < COLUNAS; c++) {
        var el = document.createElement("span");
        el.className = "binfield__col";
        el.textContent = coluna();
        /* duracoes e atrasos diferentes, senao as colunas caem em bloco */
        el.style.animationDuration = (5 + Math.random() * 11).toFixed(2) + "s";
        el.style.animationDelay = (-Math.random() * 18).toFixed(2) + "s";
        /* as colunas da frente leem-se mais que as de tras */
        el.style.opacity = (0.12 + Math.random() * 0.2).toFixed(3);
        frag.appendChild(el);
      }
      campo.appendChild(frag);
    })();
  }

  /* ------------------------------------------------------------------
     0b. Fita de binarios e etiquetas de checksum.

     A fita repete o titulo do site em binario e desliga sem animacao.
     A etiqueta de cada seccao mostra um FNV-1a do titulo em hex e em
     bits -- util para o leitor ver que o texto e um registo, e muda
     sozinho se o titulo mudar. Tudo e descartavel: se o JS falhar,
     estas linhas nao existem e o site fica igual.
     ------------------------------------------------------------------ */
  function paraBinario(numero, bits) {
    var s = (numero >>> 0).toString(2);
    while (s.length < bits) s = "0" + s;
    return s;
  }

  function fnv1a(texto) {
    var h = 0x811c9dc5;
    for (var i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  (function () {
    /* --- fita deslizante --- */
    var fita = document.getElementById("bitband");
    if (fita) {
      var destino = fita.firstElementChild;
      var nome = "GABRIEL UKJENT OLIVEIRA SANTOS";
      /* o titulo em binario, palavra a palavra, com o original visivel */
      var partes = nome.split(" ");
      var bin = partes.map(function (p) {
        var out = [];
        for (var i = 0; i < p.length; i++) {
          out.push(paraBinario(p.charCodeAt(i), 8));
        }
        return "<b>" + out.join(" ") + "</b> <span>" + p + "</span> ";
      }).join(" ");
      /* tres copias porque a fita corre para a esquerda sem fim */
      destino.innerHTML = bin + bin + bin;
      if (semMovimento) destino.style.animation = "none";
    }

    /* --- etiquetas de checksum nos titulos --- */
    var titulos = [].slice.call(document.querySelectorAll(".section__title"));
    titulos.forEach(function (h, i) {
      var h32 = fnv1a(h.textContent);
      var hex = ("00000000" + h32.toString(16).toUpperCase()).slice(-8);
      var bits = paraBinario(h32, 32);
      /* parte os bits em grupos de 4, para o olho os apanhar */
      var grupos = bits.match(/.{1,4}/g) || [];
      var marcados = grupos.map(function (g) {
        return g === "0000"
          ? '<span class="bintag__bits bintag__bits--off">' + g + "</span>"
          : '<span class="bintag__bits">' + g + "</span>";
      }).join(" ");

      var tag = document.createElement("span");
      tag.className = "bintag";
      tag.setAttribute("aria-hidden", "true");
      tag.innerHTML =
        'sec ' + paraBinario(i, 4) +
        ' <span class="bintag__hex">0x' + hex + "</span> " +
        marcados;
      h.parentNode.insertBefore(tag, h);
    });
  })();

  /* ------------------------------------------------------------------
     1. Ano no rodapé. Única coisa que este site precisava de JS.
     ------------------------------------------------------------------ */
  var ano = document.getElementById("ano");
  if (ano) ano.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------
     1b. Português / Inglês.

     O português é o original e vive no HTML. Cada pedaço traduzível
     carrega a versão inglesa em data-en; aqui trocamos o conteudo.

     Sem JS o botao nem aparece (fica hidden no HTML) e o site fica
     inteiro em português -- que e o que se quer, nao uma pagina partida.
     A opcao escolhida fica no localStorage, para quem voltar.
     ------------------------------------------------------------------ */
  var langBtn = document.getElementById("lang-toggle");
  if (langBtn) {
    var raiz = document.documentElement;
    var alvos = [].slice.call(document.querySelectorAll("[data-en]"));
    var arias = [].slice.call(document.querySelectorAll("[data-en-aria]"));

    /* guarda o português original antes de mexer em tudo */
    alvos.forEach(function (el) { el.dataset.pt = el.innerHTML; });

    function aplicar(idioma) {
      var en = idioma === "en";

      alvos.forEach(function (el) {
        el.innerHTML = en ? el.getAttribute("data-en") : el.dataset.pt;
      });
      /* os botoes com setas tambem traduzem o texto para leitores de ecra */
      arias.forEach(function (el) {
        el.setAttribute("aria-label", en ? el.getAttribute("data-en-aria")
                                        : el.getAttribute("aria-label-pt") || el.getAttribute("aria-label"));
      });

      raiz.lang = en ? "en" : "pt-PT";
      /* o botao mostra sempre para onde se vai, nunca onde se esta */
      langBtn.textContent = en ? "PT" : "EN";
      var rotulo = en ? "Mudar para português" : "Switch to English";
      langBtn.setAttribute("aria-label", rotulo);
      langBtn.setAttribute("title", rotulo);
      langBtn.setAttribute("aria-pressed", en ? "true" : "false");

      try { localStorage.setItem("idioma", idioma); } catch (e) { /* modo privado */ }
    }

    /* guarda o aria-label original em portugues antes da primeira troca */
    arias.forEach(function (el) { el.setAttribute("aria-label-pt", el.getAttribute("aria-label")); });

    var guardado = null;
    try { guardado = localStorage.getItem("idioma"); } catch (e) { /* modo privado */ }
    langBtn.hidden = false;
    aplicar(guardado === "en" ? "en" : "pt");

    langBtn.addEventListener("click", function () {
      aplicar(raiz.lang === "en" ? "pt" : "en");
    });
  }

  /* ------------------------------------------------------------------
     2. Modo apresentação.

     Melhoria progressiva e opcional. A página continua a ler-se com
     scroll, sem JS, em qualquer browser. Se o JS falhar ou o browser não
     suportar scroll-snap, ninguém perde nada: fica a página normal.

     Sem bibliotecas. Os slides são as secções que já existem, e a
     navegação usa scroll-snap nativo em vez de um framework de slides.
     ------------------------------------------------------------------ */
  var toggle = document.querySelector('[data-present="enter"]');
  var bar = document.getElementById("present-bar");
  var main = document.querySelector("main");
  if (!toggle || !bar || !main || !("scrollBehavior" in document.documentElement.style)) return;

  var slides = [].slice.call(main.querySelectorAll(".section, .hero"));
  var atEl = document.getElementById("present-at");
  var totalEl = document.getElementById("present-total");
  var idx = 0;
  var active = false;

  /* Abaixo desta escala o texto fica pequeno demais para projetar.
     Abaixo disso preferimos scroll interno a encolher mais. */
  var ESCALA_MIN = 0.55;
  /* espaco reservado no fundo para a barra de controlo */
  var RESERVA = 76;

  if (totalEl) totalEl.textContent = String(slides.length);

  /* O conteudo de cada slide e envolvido num elemento so, para poder ser
     escalado como um bloco. Feito uma vez, ao entrar no modo. */
  function preparar(s) {
    var ja = s.querySelector(":scope > .slide__inner");
    if (ja) return ja;
    var inner = document.createElement("div");
    inner.className = "slide__inner";
    while (s.firstChild) inner.appendChild(s.firstChild);
    s.appendChild(inner);
    return inner;
  }

  /* Escala o conteudo do slide ate caber na altura do ecra. Devolve
     false se mesmo assim nao couber e for preciso scroll interno. */
  function ajustar(s) {
    var inner = s.querySelector(":scope > .slide__inner");
    if (!inner) return true;

    inner.style.transform = "none";
    var disponivel = s.clientHeight - RESERVA;
    var natural = inner.scrollHeight;

    if (!natural || natural <= disponivel) {
      inner.style.transform = "";
      return true;
    }

    var escala = disponivel / natural;
    if (escala < ESCALA_MIN) escala = ESCALA_MIN;
    inner.style.transform = "scale(" + escala + ")";
    return escala > ESCALA_MIN;
  }

  function show(n) {
    idx = Math.max(0, Math.min(slides.length - 1, n));
    var alvo = slides[idx];
    if (!alvo) return;
    var topo = alvo.offsetTop - main.offsetTop;
    main.scrollTo({ top: topo, behavior: "smooth" });
    if (atEl) atEl.textContent = String(idx + 1);
    marcarOverflow(alvo);
  }

  /* um slide que nao coube scaled down avisa que ha mais para scrollar */
  function marcarOverflow(s) {
    if (!s) return;
    s.classList.toggle("is-overflowing", ajustar(s) === false);
  }

  function entrar() {
    if (active) return;
    active = true;
    document.body.classList.add("is-presenting");
    bar.hidden = false;
    /* escala todos os slides de uma vez: ao saltar para um slide, ele ja
       tem de estar certo. Medir so o slide visivel daria alturas erradas
       nos restantes. */
    var i;
    for (i = 0; i < slides.length; i++) {
      preparar(slides[i]);
      slides[i].classList.toggle("is-overflowing", ajustar(slides[i]) === false);
    }
    main.focus({ preventScroll: true });
    show(idx);
  }

  function sair(restore) {
    if (!active) return;
    active = false;
    document.body.classList.remove("is-presenting");
    bar.hidden = true;
    var i;
    for (i = 0; i < slides.length; i++) {
      slides[i].classList.remove("is-overflowing");
      var inner = slides[i].querySelector(":scope > .slide__inner");
      if (inner) inner.style.transform = "";
    }
    if (restore) {
      /* devolve quem estava a ler à secção onde tinha parado */
      var y = main.scrollTop;
      window.scrollTo({ top: y, behavior: "auto" });
    }
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-present]") : null;
    if (!b) return;
    var accao = b.getAttribute("data-present");
    if (accao === "enter") entrar();
    else if (accao === "exit") sair(true);
    else if (accao === "prev") show(idx - 1);
    else if (accao === "next") show(idx + 1);
  });

  document.addEventListener("keydown", function (e) {
    if (!active) return;
    switch (e.key) {
      case "ArrowDown": case "PageDown": case " ":
        e.preventDefault(); show(idx + 1); break;
      case "ArrowUp": case "PageUp":
        e.preventDefault(); show(idx - 1); break;
      case "Home":
        e.preventDefault(); show(0); break;
      case "End":
        e.preventDefault(); show(slides.length - 1); break;
      case "Escape":
        e.preventDefault(); sair(true); break;
    }
  });

  /* sincroniza o contador com o scroll nativo, para o touch funcionar */
  var ticking = false;
  main.addEventListener("scroll", function () {
    if (!active || ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var i, melhor = 0, dist = Infinity;

      /* O ultimo slide nunca fica "centrado": nao ha nada depois dele para
         o scroll prosseguir, por isso o browser trava-o no fundo. Se
         procurassemos pelo centro, estariamos sempre a reportar o slide
         anterior. Nos extremos, o numero de slide e o facto, nao a
         geometria. */
      var topo = main.scrollTop;
      var fundo = topo + main.clientHeight;
      var ultimo = slides.length - 1;

      if (fundo >= main.scrollHeight - 2) {
        melhor = ultimo;
      } else if (topo <= 2) {
        melhor = 0;
      } else {
        var meio = topo + main.clientHeight / 2;
        for (i = 0; i < slides.length; i++) {
          var d = Math.abs(slides[i].offsetTop + slides[i].offsetHeight / 2 - meio);
          if (d < dist) { dist = d; melhor = i; }
        }
      }

      if (melhor !== idx) {
        idx = melhor;
        if (atEl) atEl.textContent = String(idx + 1);
      }
      marcarOverflow(slides[idx]);
    });
  }, { passive: true });

  window.addEventListener("resize", function () {
    if (active) marcarOverflow(slides[idx]);
  });
})();

/* Botao de copiar: usado na carteira de Bitcoin do footer. Sem dependencias,
   e com recurso ao oldExecCommand quando a Clipboard API nao existe
   (http antigo, ou pagina sem HTTPS). */
(function () {
  var botoes = document.querySelectorAll("[data-copy]");
  if (!botoes.length) return;

  function copia(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = texto;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error("sem clipboard"));
    });
  }

  function idioma() {
    try { return localStorage.getItem("idioma") || ""; } catch (e) { return ""; }
  }

  Array.prototype.forEach.call(botoes, function (btn) {
    var alvo = document.getElementById(btn.getAttribute("data-copy"));
    if (!alvo) return;

    btn.addEventListener("click", function () {
      copia(alvo.textContent.trim()).then(function () {
        var original = btn.textContent;
        btn.textContent = idioma() === "en" ? "Copied" : "Copiado";
        btn.classList.add("is-copied");
        setTimeout(function () {
          btn.textContent = original;
          btn.classList.remove("is-copied");
        }, 1600);
      }, function () {
        /* Sem clipboard: deixa o endereco visivel para copia manual. */
        alvo.classList.add("is-selectable");
      });
    });
  });
})();
