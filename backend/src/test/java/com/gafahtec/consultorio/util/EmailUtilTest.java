package com.gafahtec.consultorio.util;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class EmailUtilTest {

	@Test
	void normalizar_pasaAMinusculaYQuitaEspacios() {
		assertThat(EmailUtil.normalizar("  GA@Correo.COM ")).isEqualTo("ga@correo.com");
	}

	@Test
	void normalizar_conservaNulo() {
		assertThat(EmailUtil.normalizar(null)).isNull();
	}
}
