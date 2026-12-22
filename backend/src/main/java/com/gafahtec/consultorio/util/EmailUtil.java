package com.gafahtec.consultorio.util;

import java.util.Locale;

public final class EmailUtil {

	private EmailUtil() {
	}

	/** Un email no distingue mayúsculas: se guarda y se compara en minúscula y sin espacios. */
	public static String normalizar(String email) {
		return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
	}
}
