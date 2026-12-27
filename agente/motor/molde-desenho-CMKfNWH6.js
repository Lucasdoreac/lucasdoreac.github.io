// src/gl/molde-desenho.js
function e(e, t, n) {
	let r = n();
	for (let n of e) {
		r.moveTo(n[0] * t, n[1] * t);
		for (let e = 2; e < n.length; e += 2) r.lineTo(n[e] * t, n[e + 1] * t);
		r.closePath();
	}
	return r;
}
function t(e) {
	let t = 0x811c9dc5;
	for (let n = 0; n < e.length; n++) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return () => (t ^= t << 13, t ^= t >>> 17, t ^= t << 5, (t >>> 0) % 1e5 / 1e5);
}
function n(e, t, n, r) {
	if (!(t.length < 4)) {
		e.beginPath(), e.moveTo(t[0], t[1]);
		for (let n = 2; n < t.length; n += 2) e.lineTo(t[n], t[n + 1]);
		e.lineWidth = n, e.strokeStyle = r, e.stroke();
	}
}
function r(e, t) {
	let n = e.length / 2, r = Array(e.length);
	for (let i = 0; i < n; i++) {
		let a = Math.max(0, i - 1), o = Math.min(n - 1, i + 1), s = e[o * 2] - e[a * 2], c = e[o * 2 + 1] - e[a * 2 + 1], l = Math.hypot(s, c) || 1;
		s /= l, c /= l, r[i * 2] = e[i * 2] - c * t, r[i * 2 + 1] = e[i * 2 + 1] + s * t;
	}
	return r;
}
function i(e, t, n, r, i, a, o) {
	let s = [];
	for (let c = 0; c <= o; c++) {
		let l = c / o, u = (1 - l) * (1 - l), d = 2 * l * (1 - l), f = l * l;
		s.push(u * e + d * n + f * i, u * t + d * r + f * a);
	}
	return s;
}
function a(a, o, s, c, l = () => new Path2D()) {
	let u = performance.now(), d = s / Math.max(...o), f = Math.round(o[0] * d), p = Math.round(o[1] * d), m = c(f, p), h = c(f, p), g = m.getContext("2d"), _ = h.getContext("2d");
	_.fillStyle = "#000", _.fillRect(0, 0, f, p);
	for (let e of [g, _]) e.lineCap = "round", e.lineJoin = "round";
	let v = Math.max(1, d * .75), y = v * 70, b = Math.ceil(f / 4), x = Math.ceil(p / 4), S = c(b, x).getContext("2d", { willReadFrequently: !0 });
	a.forEach(({ aneis: t }, n) => {
		S.fillStyle = `rgb(${n + 1},0,0)`, S.fill(e(t, d / 4, l), "evenodd");
	});
	let C = S.getImageData(0, 0, b, x).data, w = new Uint8Array(b * x), T = new Float32Array(b * x), E = new Uint8Array(b * x);
	for (let e = 0; e < w.length; e++) w[e] = C[e * 4 + 3] > 250 ? C[e * 4] : 0;
	for (let e = 0; e < x; e++) for (let t = 0; t < b; t++) {
		let n = e * b + t, r = w[n], i = !r || t === 0 || e === 0 || t === b - 1 || e === x - 1 || w[n - 1] !== r || w[n + 1] !== r || w[n - b] !== r || w[n + b] !== r;
		T[n] = r ? i ? 1 : 1e9 : 0;
	}
	let D = (e, t, n) => {
		w[t] === w[e] && T[t] + n < T[e] && (T[e] = T[t] + n);
	};
	for (let e = 1; e < x - 1; e++) for (let t = 1; t < b - 1; t++) {
		let n = e * b + t;
		T[n] <= 1 || (D(n, n - 1, 1), D(n, n - b, 1), D(n, n - b - 1, 1.414), D(n, n - b + 1, 1.414));
	}
	for (let e = x - 2; e > 0; e--) for (let t = b - 2; t > 0; t--) {
		let n = e * b + t;
		T[n] <= 1 || (D(n, n + 1, 1), D(n, n + b, 1), D(n, n + b + 1, 1.414), D(n, n + b - 1, 1.414));
	}
	let O = /* @__PURE__ */ new Map();
	for (let e = 0; e < w.length; e++) w[e] && (O.has(w[e]) || O.set(w[e], []), O.get(w[e]).push(e));
	let k = (e, t) => {
		let n = e / 4 | 0, r = t / 4 | 0;
		return n < 0 || r < 0 || n >= b || r >= x ? -1 : r * b + n;
	}, A = (e, t) => {
		let n = Math.ceil(t / 4);
		for (let t = 0; t < e.length; t += 2) {
			let r = e[t] / 4 | 0, i = e[t + 1] / 4 | 0;
			for (let e = i - n; e <= i + n; e++) for (let t = r - n; t <= r + n; t++) t >= 0 && e >= 0 && t < b && e < x && (E[e * b + t] = 1);
		}
	}, j = c(6, 6), M = j.getContext("2d");
	M.fillStyle = "#20272d", M.fillRect(0, 0, 6, 6), M.strokeStyle = "#2a333a", M.lineWidth = 1, M.beginPath(), M.moveTo(-1, 7), M.lineTo(7, -1), M.stroke();
	let N = g.createPattern(j, "repeat"), P = (e, t, n, r) => {
		_.lineWidth = t;
		let i = n;
		for (let t = 2; t < e.length; t += 2) {
			let n = e[t - 2], a = e[t - 1], o = e[t], s = e[t + 1], c = Math.hypot(o - n, s - a), l = Math.max(1, Math.ceil(c / (3 * v)));
			for (let e = 0; e < l; e++) {
				let t = (i + c * (e + .5) / l) / y % 1 * 255;
				_.strokeStyle = `rgb(${r},${t | 0},255)`, _.beginPath(), _.moveTo(n + (o - n) * e / l, a + (s - a) * e / l), _.lineTo(n + (o - n) * (e + 1) / l, a + (s - a) * (e + 1) / l), _.stroke();
			}
			i += c;
		}
	}, F = (e) => `rgb(${e},0,0)`, I = [];
	return a.forEach(({ nome: a, aneis: s }, c) => {
		let u = c + 1, f = t(a), p = (e, t) => {
			let n = k(e, t);
			return n >= 0 && w[n] === u ? T[n] * 4 : 0;
		}, m = (e, t) => {
			let n = k(e, t);
			return n >= 0 && !E[n];
		}, h = e(s, d, l), x = 1e400, S = 1e400, C = -1e400, D = -1e400;
		for (let e of s) for (let t = 0; t < e.length; t += 2) x = Math.min(x, e[t] * d), C = Math.max(C, e[t] * d), S = Math.min(S, e[t + 1] * d), D = Math.max(D, e[t + 1] * d);
		for (let e of [g, _]) e.save(), e.clip(h, "evenodd");
		g.fillStyle = N, g.fillRect(x - 2, S - 2, C - x + 4, D - S + 4), _.fillStyle = "#000", _.fillRect(x - 2, S - 2, C - x + 4, D - S + 4), g.lineWidth = v * 7, g.strokeStyle = "#825438", g.stroke(h), g.lineWidth = v * 5, g.strokeStyle = "#11161b", g.stroke(h);
		let j = O.get(u)?.filter((e) => {
			let t = (e % b + .5) * 4, n = (Math.floor(e / b) + .5) * 4;
			return t >= x && t <= C && n >= S && n <= D;
		});
		if (!j || j.length < 6) {
			for (let e of [g, _]) e.restore();
			return;
		}
		let M = j[0], L = 0, R = 0;
		for (let e of j) T[e] > T[M] && (M = e), L += e % b, R += e / b | 0;
		L /= j.length, R /= j.length;
		let z = 0, B = 0, V = 0;
		for (let e of j) {
			let t = e % b - L, n = (e / b | 0) - R;
			z += t * t, B += n * n, V += t * n;
		}
		let H = .5 * Math.atan2(2 * V, z - B), U = Math.cos(H), W = Math.sin(H), G = (M % b + .5) * 4, K = ((M / b | 0) + .5) * 4, q = T[M] * 4, J = (e, t, n) => {
			for (let [r, i] of [
				[1.25, "#070b0f"],
				[1, "#ce9060"],
				[.52, "#111417"]
			]) g.fillStyle = i, g.beginPath(), g.arc(e, t, n * r, 0, Math.PI * 2), g.fill();
		}, Y = (e, t, i) => {
			if (e.length < 8) return;
			let a = t / 2;
			n(g, e, t + 2.4 * v, "#080a0c"), n(g, e, t, "#62696c"), n(g, e, t - v, "#231c1c");
			for (let t of [-1, 1]) n(g, r(e, t * (a - v)), v, "#c18051"), a > 4 * v && n(g, r(e, t * 2.4 * v), v * .8, "#855138");
			n(g, e, v * 2.8, "#781717"), n(g, e, v * 1.2, "#ff3931"), n(_, e, v * 4.4, F(25)), P(e, v * 1.8, i, 104), A(e, a);
			let o = e.length - 2, s = e[o], c = e[o + 1], l = s - e[o - 2], u = c - e[o - 1], d = Math.hypot(l, u) || 1, f = -u / d, p = l / d;
			g.lineCap = "butt";
			for (let [e, t] of [
				[6, "#0c1015"],
				[4, "#888988"],
				[2, "#252a2c"]
			]) n(g, [
				s - f * (a + v),
				c - p * (a + v),
				s + f * (a + v),
				c + p * (a + v)
			], e * v, t);
			g.lineCap = "round";
			for (let e of [-1, 1]) J(s + f * e * a, c + p * e * a, v);
		}, X = q < v * 6, Z = Math.max(v * 3, Math.min(q * .3, v * 22)), Q = Math.min(v * 12, Math.max(v * 5, q * .62)), $ = f() * y;
		X || A([G, K], Z + v * 2);
		let ee = (e, t, r) => {
			let i = (n, i) => [G + e * n - t * i * r, K + t * n + e * i * r];
			for (let e = 0; e < 4; e++) {
				let t = Z * (.45 + e * .16), r = e * 4 * v, a = (57 - 2 * e) * d, o = t + r, [s, c] = i(a, o);
				if (p(s, c) < 3 * v) continue;
				let l = (37 - e * 2) * d, u = [
					...i(Z, t),
					...i(l, t),
					...i(l + r, o),
					s,
					c
				];
				n(g, u, v * 2.1, "#0b0f12"), n(g, u, v * 1.2, "#bd8056"), J(s, c, v * 1.6);
				for (let e = 2; e < u.length; e += 2) {
					let t = u[e] - u[e - 2], n = u[e + 1] - u[e - 1], r = Math.ceil(Math.hypot(t, n) / 4);
					for (let i = 0; i < r; i++) A([u[e] - t * i / r, u[e + 1] - n * i / r], v);
				}
			}
		};
		if (a === "O-lente") for (let [e, t] of [
			[1, 0],
			[0, 1],
			[-1, 0],
			[0, -1]
		]) {
			Y(i(G, K, G + e * 33 * d, K + t * 33 * d, G + e * 66 * d, K + t * 66 * d, 24), v * 13, $);
			for (let n of [-1, 1]) ee(e, t, n);
		}
		else if (a.startsWith("C-inserto-") || a === "O-aro") {
			let e = a === "O-aro", t = (e ? 631 : 402) * d, n = (e ? 672 : 671) * d, r = Math.atan2(K - n, G - t), i = Math.hypot(K - n, G - t);
			for (let a of [-1, 1]) {
				let o = [G, K];
				for (let s = .04; s < Math.PI - .04; s += .04) {
					let c = t + i * Math.cos(r + a * s), l = n + i * Math.sin(r + a * s);
					if (!e && p(c, l) < 4 * v) break;
					o.push(c, l);
				}
				Y(o, e ? v * 6 : Q, $);
			}
		} else if (a === "foice-lamina") Y(i(G, K, 644 * d, 194 * d, 544 * d, 155 * d, 42), Q, $), Y(i(G, K, 602 * d, 421 * d, 450 * d, 337 * d, 46), Q, $);
		else if (a === "nariz") for (let e of [491, 536]) Y(i(G, K, G, 738 * d, e * d, 775 * d, 14), Q, $);
		else if (a.endsWith("-cotovelo")) {
			let e = a.startsWith("E-");
			for (let [t, n] of [
				[249, 765],
				[331, 795],
				[284, 827]
			]) {
				let r = (e ? t : o[0] - t) * d;
				Y(i(G, K, (G + r) / 2, (K + n * d) / 2, r, n * d, 14), Q, $);
			}
		} else for (let e of [-1, 1]) {
			let t = 0;
			for (let n of j) {
				let r = (n % b + .5) * 4 - G, i = (Math.floor(n / b) + .5) * 4 - K;
				Math.abs(r * W - i * U) < 6 && (t = Math.max(t, e * (r * U + i * W)));
			}
			if (t -= v * 3, t < Z + v * 5) continue;
			let n = t * e;
			Y(i(G, K, G + U * n * .5, K + W * n * .5, G + U * n, K + W * n, Math.ceil(t / (v * 4))), Q, $);
		}
		let te = Math.min(12, Math.floor(j.length / 60)), ne = Math.max(1, Math.min(2.4, q / (v * 22)));
		for (let e = 0, t = 0; e < 60 && t < te; e++) {
			let e = j[f() * j.length | 0], n = (e % b + .5) * 4, r = ((e / b | 0) + .5) * 4, i = v * (1.6 + f() * 1.6) * ne;
			if (!(p(n, r) < i + v * 3 || !m(n, r) || !m(n + i, r) || !m(n - i, r) || !m(n, r + i) || !m(n, r - i))) {
				if (f() < .6) g.fillStyle = "#91999e", g.beginPath(), g.arc(n, r, i, 0, 7), g.fill(), g.fillStyle = "#121518", g.beginPath(), g.arc(n, r, i, -.6, .9), g.lineTo(n, r), g.fill(), g.fillStyle = "#535b63", g.beginPath(), g.arc(n, r, i * .72, 0, 7), g.fill(), g.strokeStyle = "#181b1f", g.lineWidth = v * .3, g.beginPath(), g.moveTo(n - i * .5, r), g.lineTo(n + i * .5, r), g.moveTo(n, r - i * .5), g.lineTo(n, r + i * .5), g.stroke();
				else {
					let e = f() < .5, t = i * 1.8, a = i * .9, [o, s] = e ? [t, a] : [a, t];
					g.fillStyle = "#845d41", g.fillRect(n - o / 2, r - s / 2, o, s), g.fillStyle = "#c1b8a4", e ? (g.fillRect(n - o / 2, r - s / 2, o * .22, s), g.fillRect(n + o / 2 - o * .22, r - s / 2, o * .22, s)) : (g.fillRect(n - o / 2, r - s / 2, o, s * .22), g.fillRect(n - o / 2, r + s / 2 - s * .22, o, s * .22));
				}
				A([n, r], i + v), t++;
			}
		}
		if (!X) {
			_.fillStyle = "#000", _.fillRect(G - Z, K - Z, 2 * Z, 2 * Z), g.fillStyle = "#15191c", g.fillRect(G - Z - v, K - Z - v, 2 * Z + 2 * v, 2 * Z + 2 * v), g.strokeStyle = "#2e353b", g.lineWidth = v * .6, g.strokeRect(G - Z - v, K - Z - v, 2 * Z + 2 * v, 2 * Z + 2 * v);
			let e = Math.max(3, Math.round(Z / (v * 1.8)));
			for (let t = 0; t < e; t++) {
				let n = -Z + (t + .5) * (2 * Z / e);
				for (let [e, t, r, i] of [
					[
						G + n - v * .4,
						K - Z - v * 2.6,
						v * .8,
						v * 1.6
					],
					[
						G + n - v * .4,
						K + Z + v,
						v * .8,
						v * 1.6
					],
					[
						G - Z - v * 2.6,
						K + n - v * .4,
						v * 1.6,
						v * .8
					],
					[
						G + Z + v,
						K + n - v * .4,
						v * 1.6,
						v * .8
					]
				]) g.fillStyle = "#c1ad8f", g.fillRect(e, t, r, i);
			}
			g.fillStyle = "#0b0d0f", g.fillRect(G - Z * .8, K - Z * .8, Z * 1.6, Z * 1.6), g.strokeStyle = "#262c31", g.lineWidth = v * .5, g.beginPath(), g.arc(G, K, Z * .55, 0, 7), g.stroke(), _.strokeStyle = F(150), _.lineWidth = v * .6, _.strokeRect(G - Z * .74, K - Z * .74, Z * 1.48, Z * 1.48), _.fillStyle = F(230), _.beginPath(), _.arc(G, K, Z * .3, 0, 7), _.fill(), I.push({
				nome: a,
				x: G / d,
				y: K / d,
				lado: Z * 2 / d
			});
		}
		for (let e of [g, _]) e.restore();
	}), {
		base: m,
		luz: h,
		chips: I,
		ms: performance.now() - u
	};
}
export { a as desenharFundos };
