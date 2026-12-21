package com.gafahtec.consultorio.util;

/** Resume un User-Agent como "Navegador en Sistema" para mostrarlo en la lista de sesiones. */
public final class DispositivoUtil {

	private static final int MAX = 120;

	private DispositivoUtil() {
	}

	public static String describir(String userAgent) {
		if (userAgent == null || userAgent.isBlank()) {
			return "Dispositivo desconocido";
		}
		String descripcion = navegador(userAgent) + " en " + sistema(userAgent);
		return descripcion.length() > MAX ? descripcion.substring(0, MAX) : descripcion;
	}

	// Edge, Opera y Chrome también dicen "Chrome"/"Safari": el orden importa.
	private static String navegador(String ua) {
		if (ua.contains("Edg/") || ua.contains("Edge/")) {
			return "Edge";
		}
		if (ua.contains("OPR/") || ua.contains("Opera")) {
			return "Opera";
		}
		if (ua.contains("Firefox/")) {
			return "Firefox";
		}
		if (ua.contains("Chrome/") || ua.contains("CriOS/")) {
			return "Chrome";
		}
		if (ua.contains("Safari/")) {
			return "Safari";
		}
		return "Navegador";
	}

	// Android e iPhone también dicen "Linux"/"Mac OS X": el orden importa.
	private static String sistema(String ua) {
		if (ua.contains("Android")) {
			return "Android";
		}
		if (ua.contains("iPhone") || ua.contains("iPad")) {
			return "iOS";
		}
		if (ua.contains("Windows")) {
			return "Windows";
		}
		if (ua.contains("Mac OS X") || ua.contains("Macintosh")) {
			return "macOS";
		}
		if (ua.contains("Linux")) {
			return "Linux";
		}
		return "sistema desconocido";
	}
}
