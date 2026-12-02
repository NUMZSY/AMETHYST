package dev.snowballclient.client.gui;

import dev.snowballclient.client.gui.theme.Theme;
import dev.snowballclient.client.hud.GuiDraw;
import dev.snowballclient.client.ui.Canvas;
import dev.snowballclient.client.ui.UiTexture;

/**
 * The Amethyst loading screen, drawn over Minecraft's own while the game loads its resources.
 * The background and progress treatment are drawn from shapes, while the identity mark always comes
 * from the bundled supplied shard texture.
 */
public final class LoadingArt {
	private static final int SKY_TOP = 0xFF241238;
	private static final int SKY_BOTTOM = 0xFF08050F;
	/** The one colour that stands for the whole screen, for Minecraft to fade in its own fill with. */
	public static final int BACKGROUND = 0xFF10091A;
	private static final int BAR_W = 180;
	private static final int BAR_H = 4;
	/** Used while the loading screen is drawn before the client's own theme has been read from disk. */
	public static final Theme DEFAULT_THEME = new Theme();

	private LoadingArt() {
	}

	/**
	 * @param progress  how much of the load is done, 0 to 1
	 * @param alpha     0 while invisible, 1 while fully shown; Minecraft fades this in and out
	 * @param seconds   time since the screen appeared, for the gentle bob
	 * @param withText  false before the font is usable, when only the shapes can be drawn
	 * @param logo      the canonical supplied Amethyst shard texture
	 */
	public static void draw(Canvas c, float progress, float alpha, Theme theme, float seconds, boolean withText, UiTexture logo) {
		if (alpha <= 0.01f) return;
		int width = c.guiWidth();
		int height = c.guiHeight();
		int accent = theme.accent();

		GuiDraw.verticalGradient(c, 0, 0, width, height, Theme.withAlpha(SKY_TOP, alpha), Theme.withAlpha(SKY_BOTTOM, alpha), 24);
		// A little extra darkness top and bottom, so the middle reads as lit.
		GuiDraw.verticalGradient(c, 0, 0, width, height / 4, Theme.withAlpha(0xFF000000, 0.35f * alpha), Theme.withAlpha(0xFF000000, 0f), 8);
		GuiDraw.verticalGradient(c, 0, height - height / 4, width, height / 4, Theme.withAlpha(0xFF000000, 0f), Theme.withAlpha(0xFF000000, 0.4f * alpha), 8);

		int centreX = width / 2;
		int logoSize = Math.max(48, Math.min(96, height / 5));
		int centreY = height / 2 - logoSize / 4;
		float bob = (float) Math.sin(seconds * 1.7f);
		int logoY = centreY + Math.round(bob * logoSize * 0.06f);

		GuiDraw.glow(c, centreX, logoY, logoSize * 3, Theme.withAlpha(accent, 0.42f * alpha), 16);
		c.drawTexture(logo, centreX - logoSize / 2, logoY - logoSize / 2, logoSize, logoSize, Theme.withAlpha(0xFFFFFFFF, alpha));

		int barX = centreX - BAR_W / 2;
		int barY = logoY + logoSize / 2 + 34;
		GuiDraw.roundedRect(c, barX, barY, BAR_W, BAR_H, BAR_H / 2, Theme.withAlpha(0xFF1A2434, 0.9f * alpha));
		int done = Math.round(BAR_W * Math.max(0f, Math.min(1f, progress)));
		if (done > 1) {
			GuiDraw.roundedRect(c, barX, barY, done, BAR_H, BAR_H / 2, Theme.withAlpha(accent, alpha));
			GuiDraw.circle(c, barX + done, barY + BAR_H / 2, BAR_H, Theme.withAlpha(accent, 0.35f * alpha));
		}

		if (!withText) return;
		UiText.setDensity(c.guiScale());
		UiText.drawCentered(c, "Amethyst CLIENT", UiText.TITLE_SMALL, centreX, barY - 24, Theme.withAlpha(theme.text(), alpha));
		UiText.drawCentered(c, Math.round(progress * 100) + "%", UiText.DETAIL, centreX, barY + BAR_H + 8, Theme.withAlpha(theme.mutedText(), 0.9f * alpha));
	}
}
