package com.gafahtec.consultorio.util;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class DispositivoUtilTest {

	@Test
	void chromeEnWindows() {
		String ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
		assertEquals("Chrome en Windows", DispositivoUtil.describir(ua));
	}

	@Test
	void edgeNoSeConfundeConChrome() {
		String ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36 Edg/124.0";
		assertEquals("Edge en Windows", DispositivoUtil.describir(ua));
	}

	@Test
	void safariEnIphoneEsIos() {
		String ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Safari/604.1";
		assertEquals("Safari en iOS", DispositivoUtil.describir(ua));
	}

	@Test
	void chromeEnAndroidNoEsLinux() {
		String ua = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36";
		assertEquals("Chrome en Android", DispositivoUtil.describir(ua));
	}

	@Test
	void sinUserAgent() {
		assertEquals("Dispositivo desconocido", DispositivoUtil.describir(null));
		assertEquals("Dispositivo desconocido", DispositivoUtil.describir("  "));
	}
}
