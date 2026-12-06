import { describe, it, expect } from "vitest";
import {
  CUERPOS, cuerpoDesdeQuery, normalizarCuerpo, puntosQuiz, resultadoQuiz, ordenarParaCuerpo, prendasShowroom,
  indiceCircular, indiceDePrenda, teResaltaPara, medidasDeTalla, enlaceAbsoluto, mensajeShowroom, mensajeAvisame,
  mensajePedirFoto, mensajePedirFotoMovil, mensajeShowroomMovil, enlaceProbador, QUIZ, CUERPOS_RIEL, etiquetaCorta, ventanaPuntos,
} from "./logica.js";

describe("CUERPOS", () => {
  it("5 cuerpos, pera, reloj y manzana primero (spec elegir_cuerpo_pantalla.orden)", () => {
    expect(CUERPOS.map((c) => c.id)).toEqual(["pera", "reloj", "manzana", "rectangulo", "triangulo_invertido"]);
  });
  it("cada cuerpo trae frase, cómo reconocerlo y 3 'te resalta'", () => {
    CUERPOS.forEach((c) => {
      expect(c.frase).toBeTruthy();
      expect(c.corto).toBeTruthy();
      expect(c.comoReconocerlo).toBeTruthy();
      expect(c.teResalta).toHaveLength(3);
    });
  });
});

describe("normalizarCuerpo", () => {
  it("ids guardados quedan igual", () => {
    expect(normalizarCuerpo("pera")).toBe("pera");
    expect(normalizarCuerpo("reloj")).toBe("reloj");
    expect(normalizarCuerpo("triangulo_invertido")).toBe("triangulo_invertido");
  });
  it("ids de la spec pasan al id guardado", () => {
    expect(normalizarCuerpo("reloj_arena")).toBe("reloj");
    expect(normalizarCuerpo("rectangulo")).toBe("rectangulo");
  });
  it("mayúsculas, tildes, espacios y guiones", () => {
    expect(normalizarCuerpo(" Reloj-Arena ")).toBe("reloj");
    expect(normalizarCuerpo("Triángulo invertido")).toBe("triangulo_invertido");
    expect(normalizarCuerpo("RECTÁNGULO")).toBe("rectangulo");
  });
  it("desconocido, vacío, null → null", () => {
    expect(normalizarCuerpo("ovalo")).toBeNull();
    expect(normalizarCuerpo("")).toBeNull();
    expect(normalizarCuerpo(null)).toBeNull();
    expect(normalizarCuerpo(undefined)).toBeNull();
  });
});

describe("cuerpoDesdeQuery", () => {
  it("?c= válido manda sobre el guardado", () => {
    expect(cuerpoDesdeQuery("reloj_arena", "pera")).toEqual({ cuerpo: "reloj", verTodo: false, elegir: false });
  });
  it("sin ?c= usa el guardado", () => {
    expect(cuerpoDesdeQuery(undefined, "manzana")).toEqual({ cuerpo: "manzana", verTodo: false, elegir: false });
  });
  it("?c= inválido cae al guardado", () => {
    expect(cuerpoDesdeQuery("xx", "pera").cuerpo).toBe("pera");
  });
  it("sin nada → hay que elegir", () => {
    expect(cuerpoDesdeQuery(undefined, null)).toEqual({ cuerpo: null, verTodo: false, elegir: true });
    expect(cuerpoDesdeQuery("xx", null).elegir).toBe(true);
  });
  it("?c=todo → ver todo aunque haya guardado", () => {
    expect(cuerpoDesdeQuery("todo", "pera")).toEqual({ cuerpo: null, verTodo: true, elegir: false });
    expect(cuerpoDesdeQuery("TODO", null).verTodo).toBe(true);
  });
});

describe("quiz", () => {
  it("3 preguntas con 3, 3 y 4 opciones", () => {
    expect(QUIZ.map((q) => q.opciones.length)).toEqual([3, 3, 4]);
  });
  it("suma los puntos de cada respuesta", () => {
    // caderas (pera 2) · sí bastante (reloj 2, pera 1) · caderas y muslos (pera 2)
    expect(puntosQuiz([0, 0, 0])).toEqual({ reloj: 2, pera: 5, manzana: 0, rectangulo: 0, triangulo_invertido: 0 });
    expect(resultadoQuiz([0, 0, 0])).toBe("pera");
  });
  it("manzana: hombros o busto · casi no · abdomen", () => {
    expect(resultadoQuiz([1, 2, 1])).toBe("manzana");
  });
  it("rectángulo: parecidos · un poco · parejo", () => {
    expect(resultadoQuiz([2, 1, 3])).toBe("rectangulo");
  });
  it("triángulo invertido: hombros o busto · un poco · busto y espalda", () => {
    expect(resultadoQuiz([1, 1, 2])).toBe("triangulo_invertido");
  });
  it("empate reloj-pera gana reloj de arena", () => {
    // parecidos (reloj 1, rect 1) · sí bastante (reloj 2, pera 1) · caderas (pera 2) → reloj 3, pera 3
    expect(puntosQuiz([2, 0, 0]).reloj).toBe(3);
    expect(puntosQuiz([2, 0, 0]).pera).toBe(3);
    expect(resultadoQuiz([2, 0, 0])).toBe("reloj");
  });
  it("empate pera-manzana gana pera", () => {
    // caderas (pera 2) · abdomen (manzana 2)
    expect(resultadoQuiz([0, undefined, 1])).toBe("pera");
  });
  it("empate rectángulo-triángulo gana rectángulo", () => {
    // un poco (rect 1, tri 1)
    expect(resultadoQuiz([undefined, 1])).toBe("rectangulo");
  });
  it("sin respuestas o respuestas fuera de rango → null", () => {
    expect(resultadoQuiz([])).toBeNull();
    expect(resultadoQuiz([9, 9, 9])).toBeNull();
    expect(resultadoQuiz()).toBeNull();
  });
});

describe("ordenarParaCuerpo", () => {
  const a = { id: "a" };
  const b = { id: "b", idealPara: ["pera"] };
  const c = { id: "c", formasConFoto: ["pera"] };
  const d = { id: "d", formasConFoto: ["reloj"], idealPara: ["pera"] };
  const e = { id: "e", formasConFoto: ["pera", "reloj"] };

  it("foto en ese cuerpo primero, luego ideal para, luego el resto; estable", () => {
    expect(ordenarParaCuerpo([a, b, c, d, e], "pera").map((p) => p.id)).toEqual(["c", "e", "b", "d", "a"]);
  });
  it("otro cuerpo cambia el orden", () => {
    expect(ordenarParaCuerpo([a, b, c, d, e], "reloj").map((p) => p.id)).toEqual(["d", "e", "a", "b", "c"]);
  });
  it("sin cuerpo → mismo orden, copia nueva", () => {
    const lista = [a, b, c];
    const r = ordenarParaCuerpo(lista, null);
    expect(r).toEqual(lista);
    expect(r).not.toBe(lista);
  });
  it("lista vacía o sin lista → []", () => {
    expect(ordenarParaCuerpo([], "pera")).toEqual([]);
    expect(ordenarParaCuerpo(undefined, "pera")).toEqual([]);
  });
  it("formasConFoto con ids raros no cuenta como foto", () => {
    expect(ordenarParaCuerpo([a, { id: "x", formasConFoto: ["ovalo"] }], "pera").map((p) => p.id)).toEqual(["a", "x"]);
  });
});

describe("prendasShowroom", () => {
  const prendas = [
    { id: "v1", categoria: "Vestido" },
    { id: "b1", categoria: "Blusa" },
    { id: "b2", categoria: "Blusas", formasConFoto: ["manzana"] },
  ];
  it("filtra por categoría y ordena para el cuerpo", () => {
    expect(prendasShowroom(prendas, "blusa", "manzana").map((p) => p.id)).toEqual(["b2", "b1"]);
  });
  it("sin categoría → todas", () => {
    expect(prendasShowroom(prendas, "", null).map((p) => p.id)).toEqual(["v1", "b1", "b2"]);
  });
  it("categoría sin prendas → []", () => {
    expect(prendasShowroom(prendas, "short", "pera")).toEqual([]);
  });
});

describe("indiceCircular", () => {
  it("avanza y retrocede", () => {
    expect(indiceCircular(1, 1, 5)).toBe(2);
    expect(indiceCircular(1, -1, 5)).toBe(0);
  });
  it("da la vuelta en los dos sentidos", () => {
    expect(indiceCircular(4, 1, 5)).toBe(0);
    expect(indiceCircular(0, -1, 5)).toBe(4);
  });
  it("una sola prenda se queda en 0", () => {
    expect(indiceCircular(0, 1, 1)).toBe(0);
    expect(indiceCircular(0, -1, 1)).toBe(0);
  });
  it("total 0, negativo o inválido → 0", () => {
    expect(indiceCircular(3, 1, 0)).toBe(0);
    expect(indiceCircular(3, 1, -2)).toBe(0);
    expect(indiceCircular(3, 1, undefined)).toBe(0);
  });
  it("índice inválido cuenta como 0", () => {
    expect(indiceCircular(undefined, 1, 3)).toBe(1);
  });
});

describe("CUERPOS_RIEL / etiquetaCorta", () => {
  it("5 cuerpos en el orden de la maqueta, todos ids válidos", () => {
    expect(CUERPOS_RIEL.map((c) => c.id)).toEqual(["reloj", "pera", "manzana", "rectangulo", "triangulo_invertido"]);
    CUERPOS_RIEL.forEach((c) => expect(CUERPOS.some((x) => x.id === c.id)).toBe(true));
  });
  it("etiquetas cortas para el riel de 64 px", () => {
    expect(CUERPOS_RIEL.map((c) => c.etiqueta)).toEqual(["Reloj de arena", "Pera", "Manzana", "Rectángulo", "Triángulo invertido"]);
    CUERPOS_RIEL.forEach((c) => expect(c.etiqueta).not.toMatch(/\./));
  });
  it("etiquetaCorta: id desconocido, null o idSpec sin normalizar → vacío", () => {
    expect(etiquetaCorta("pera")).toBe("Pera");
    expect(etiquetaCorta("ovalo")).toBe("");
    expect(etiquetaCorta(null)).toBe("");
    expect(etiquetaCorta("reloj_arena")).toBe("");
  });
});

describe("ventanaPuntos", () => {
  it("menos prendas que el máximo: todas", () => {
    expect(ventanaPuntos(2, 5)).toEqual({ desde: 0, hasta: 5 });
  });
  it("exactamente el máximo: todas", () => {
    expect(ventanaPuntos(6, 7)).toEqual({ desde: 0, hasta: 7 });
  });
  it("al principio queda pegada al inicio", () => {
    expect(ventanaPuntos(0, 20)).toEqual({ desde: 0, hasta: 7 });
    expect(ventanaPuntos(3, 20)).toEqual({ desde: 0, hasta: 7 });
  });
  it("en el medio queda centrada en la actual", () => {
    expect(ventanaPuntos(10, 20)).toEqual({ desde: 7, hasta: 14 });
  });
  it("al final queda pegada al último", () => {
    expect(ventanaPuntos(19, 20)).toEqual({ desde: 13, hasta: 20 });
    expect(ventanaPuntos(17, 20)).toEqual({ desde: 13, hasta: 20 });
  });
  it("la actual siempre queda dentro de la ventana", () => {
    for (let i = 0; i < 20; i++) {
      const { desde, hasta } = ventanaPuntos(i, 20);
      expect(i >= desde && i < hasta).toBe(true);
      expect(hasta - desde).toBe(7);
    }
  });
  it("máximo par: igual cabe la actual", () => {
    expect(ventanaPuntos(5, 10, 4)).toEqual({ desde: 3, hasta: 7 });
  });
  it("una sola prenda", () => expect(ventanaPuntos(0, 1)).toEqual({ desde: 0, hasta: 1 }));
  it("total 0, negativo o inválido → vacío", () => {
    expect(ventanaPuntos(0, 0)).toEqual({ desde: 0, hasta: 0 });
    expect(ventanaPuntos(0, -3)).toEqual({ desde: 0, hasta: 0 });
    expect(ventanaPuntos(0, undefined)).toEqual({ desde: 0, hasta: 0 });
  });
  it("máximo 0 o negativo → vacío", () => {
    expect(ventanaPuntos(0, 5, 0)).toEqual({ desde: 0, hasta: 0 });
    expect(ventanaPuntos(0, 5, -1)).toEqual({ desde: 0, hasta: 0 });
  });
  it("índice fuera de rango o inválido se acota", () => {
    expect(ventanaPuntos(50, 20)).toEqual({ desde: 13, hasta: 20 });
    expect(ventanaPuntos(-4, 20)).toEqual({ desde: 0, hasta: 7 });
    expect(ventanaPuntos(undefined, 20)).toEqual({ desde: 0, hasta: 7 });
  });
});

describe("indiceDePrenda", () => {
  const lista = [{ id: "a" }, { id: "b" }];
  it("encuentra la pedida", () => expect(indiceDePrenda(lista, "b")).toBe(1));
  it("no está o sin id → 0", () => {
    expect(indiceDePrenda(lista, "zz")).toBe(0);
    expect(indiceDePrenda(lista, undefined)).toBe(0);
    expect(indiceDePrenda([], "a")).toBe(0);
  });
});

describe("teResaltaPara", () => {
  it("lista de la spec del cuerpo", () => {
    expect(teResaltaPara("reloj")).toEqual(["Prendas que marcan la cintura", "Escotes en V y cruzados", "Telas con caída que acompañan la curva"]);
  });
  it("agrega la nota de horma de la prenda para ese cuerpo", () => {
    const p = { notaHorma: { pera: "  El vuelo empieza en la cintura  ", reloj: "otra" } };
    expect(teResaltaPara("pera", p)).toHaveLength(4);
    expect(teResaltaPara("pera", p).at(-1)).toBe("El vuelo empieza en la cintura");
  });
  it("nota vacía o de otro tipo se ignora", () => {
    expect(teResaltaPara("pera", { notaHorma: { pera: "   " } })).toHaveLength(3);
    expect(teResaltaPara("pera", { notaHorma: { pera: 5 } })).toHaveLength(3);
  });
  it("sin cuerpo o cuerpo desconocido → []", () => {
    expect(teResaltaPara(null)).toEqual([]);
    expect(teResaltaPara("ovalo")).toEqual([]);
  });
});

describe("medidasDeTalla", () => {
  const p = { medidas: { M: { busto: 100, cintura: 0, cadera: "110", largo: null } } };
  it("solo campos > 0, en orden busto-cintura-cadera-largo", () => {
    expect(medidasDeTalla(p, "M")).toEqual([
      { id: "busto", texto: "Busto", valor: 100 },
      { id: "cadera", texto: "Cadera", valor: 110 },
    ]);
  });
  it("talla sin medidas, talla rara, sin talla o sin prenda → []", () => {
    expect(medidasDeTalla(p, "L")).toEqual([]);
    expect(medidasDeTalla(p, "XS")).toEqual([]);
    expect(medidasDeTalla(p, "")).toEqual([]);
    expect(medidasDeTalla(null, "M")).toEqual([]);
  });
});

describe("WhatsApp", () => {
  const prenda = { id: "abc", nombre: "Blusa Cruzada", precioVenta: 64900 };
  const enlace = "https://curvy.test/#/p/abc";
  // fmt usa espacio duro del Intl; se compara con el mismo formato.
  const precio = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(64900);

  it("enlaceAbsoluto une origen y hash con una sola barra", () => {
    expect(enlaceAbsoluto("https://curvy.test", "#/p/abc")).toBe(enlace);
    expect(enlaceAbsoluto("https://curvy.test/", "#/p/abc")).toBe(enlace);
  });

  it("con talla y cuerpo: plantilla principal", () => {
    expect(mensajeShowroom({ prenda, talla: "2XL", cuerpo: "reloj", enlace })).toBe(
      `Hola Curvy, vi en el showroom *Blusa Cruzada* (${precio}) y la quiero en talla *2XL*. Mi tipo de cuerpo es *Reloj de arena*. ¿Está disponible?\n${enlace}`,
    );
  });
  it("sin talla: plantilla_sin_talla", () => {
    expect(mensajeShowroom({ prenda, cuerpo: "pera", enlace })).toBe(
      `Hola Curvy, me gustó *Blusa Cruzada* (${precio}). Soy tipo *Pera*, ¿me ayudas a elegir la talla?\n${enlace}`,
    );
  });
  it("sin cuerpo: sin frase de cuerpo", () => {
    expect(mensajeShowroom({ prenda, talla: "M", enlace })).not.toMatch(/cuerpo/);
    expect(mensajeShowroom({ prenda, enlace })).toBe(`Hola Curvy, me gustó *Blusa Cruzada* (${precio}). ¿Me ayudas a elegir la talla?\n${enlace}`);
  });
  it("usa el precio de oferta vigente", () => {
    const oferta = { ...prenda, ofertaActiva: true, precioOferta: 50000 };
    const precioOferta = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(50000);
    expect(mensajeShowroom({ prenda: oferta, talla: "M" })).toContain(`(${precioOferta})`);
  });
  it("sin enlace no deja salto de línea suelto", () => {
    expect(mensajeShowroom({ prenda, talla: "M" }).endsWith("¿Está disponible?")).toBe(true);
  });
  it("sin emojis", () => {
    const todos = [
      mensajeShowroom({ prenda, talla: "M", cuerpo: "pera", enlace }),
      mensajeShowroom({ prenda, cuerpo: "pera", enlace }),
      mensajeAvisame({ prenda, talla: "S", enlace }),
      mensajePedirFoto({ prenda, cuerpo: "manzana", enlace }),
    ];
    todos.forEach((t) => expect(t).not.toMatch(/\p{Extended_Pictographic}/u));
  });
  it("avísame con talla agotada", () => {
    expect(mensajeAvisame({ prenda, talla: "S", enlace })).toBe(`Hola Curvy, me gustó *Blusa Cruzada* en talla *S* pero está agotada. ¿Me avisan cuando llegue?\n${enlace}`);
  });
  it("celular con talla: texto exacto con 🤍 y enlace al probador", () => {
    expect(mensajeShowroomMovil({ prenda, talla: "2XL", cuerpo: "reloj" })).toBe(
      `Hola Curvy 🤍 Me gustó *Blusa Cruzada* (${precio}) en talla *2XL*. Soy tipo *Reloj de arena*, ¿está disponible?
https://curvyvup.web.app/#/showroom?c=reloj_arena&p=${prenda.id}`,
    );
  });
  it("celular sin talla: mensaje de siempre con 🤍 y enlace al probador", () => {
    expect(mensajeShowroomMovil({ prenda, cuerpo: "pera" })).toBe(
      `Hola Curvy 🤍 Me gustó *Blusa Cruzada* (${precio}). Soy tipo *Pera*, ¿me ayudas a elegir la talla?
https://curvyvup.web.app/#/showroom?c=pera&p=${prenda.id}`,
    );
  });
  it("enlace del probador sin cuerpo: solo la prenda", () => {
    expect(enlaceProbador({ prenda })).toBe(`https://curvyvup.web.app/#/showroom?p=${prenda.id}`);
    expect(mensajeShowroomMovil({ prenda, talla: "M" })).toContain("en talla *M*. ¿Está disponible?");
  });
  it("pedir foto en celular: texto exacto con 🤍 y talla en blanco", () => {
    expect(mensajePedirFotoMovil({ prenda, cuerpo: "rectangulo" })).toBe("Hola Curvy 🤍 Quiero ver *Blusa Cruzada* en cuerpo tipo *Rectángulo*, talla ___");
    expect(mensajePedirFotoMovil({ prenda, cuerpo: "reloj" })).toContain("tipo *Reloj de arena*");
  });
  it("pedir foto con y sin cuerpo", () => {
    expect(mensajePedirFoto({ prenda, cuerpo: "manzana", enlace })).toBe(`Hola Curvy, quiero ver *Blusa Cruzada* en un cuerpo tipo *Manzana*. ¿Me mandan una foto?\n${enlace}`);
    expect(mensajePedirFoto({ prenda })).toBe("Hola Curvy, quiero ver *Blusa Cruzada* puesta. ¿Me mandan una foto?");
  });
});
