package dev.snowballclient.client.social;

import java.util.Locale;

/**
 * What a Amethyst account is: the rank the backend says it holds, the badge it wears in the player
 * list, and what it is allowed to do. The client never decides a rank - it only ever displays the
 * one the server sent - so editing these files gives nobody anything.
 *
 * <p>Ranks are listed from least to most: {@link #outranks} compares them by that order.
 */
public enum Rank {
	// Each badge is a glyph of Amethyst's own icon font, published by client/tools/make-rank-badges.mjs
	// in this order: a glass chip with a mark in it. Amethyst wears the supplied shard on dark glass,
	// Amethyst+ the shard and a plus on the accent surface, and every rank above them its own mark on its own
	// colour.
	SNOWBALL("snowball", "Amethyst", "Amethyst", '\uE000', 0xFFC7D2DD),
	PLUS("plus", "Amethyst+", "Amethyst+", '\uE001', 0xFF9FD8FF),
	TESTER("tester", "Amethyst Tester", "Tester", '\uE002', 0xFF5CD6A8),
	BUG_HUNTER("bug_hunter", "Amethyst Bug Hunter", "Bug Hunter", '\uE003', 0xFFFFD166),
	PARTNER("partner", "Amethyst Partner", "Partner", '\uE004', 0xFFFFA24D),
	STAFF("staff", "Amethyst Staff", "Staff", '\uE005', 0xFF5C8CFF),
	DEVELOPER("developer", "Amethyst Developer", "Developer", '\uE006', 0xFFB57BFF),
	OWNER("owner", "Amethyst Owner", "Owner", '\uE007', 0xFF7FCBFF);

	/** What the backend calls this rank. */
	private final String id;
	/** The full name, for profiles and the admin panel. */
	private final String name;
	/** The rank's short name. The player list shows the badge rather than writing it out. */
	private final String tag;
	/** The glyph of Amethyst's own icon font that draws this rank's badge. */
	private final char badge;
	private final int color;

	Rank(String id, String name, String tag, char badge, int color) {
		this.id = id;
		this.name = name;
		this.tag = tag;
		this.badge = badge;
		this.color = color;
	}

	public String id() {
		return id;
	}

	public String rankName() {
		return name;
	}

	public String tag() {
		return tag;
	}

	public char badge() {
		return badge;
	}

	public int color() {
		return color;
	}

	/** Amethyst+ features belong to Plus and to every rank above it. */
	public boolean hasPlus() {
		return ordinal() >= PLUS.ordinal();
	}

	public boolean outranks(Rank other) {
		return ordinal() > other.ordinal();
	}

	public static Rank byId(String value) {
		if (value == null) return SNOWBALL;
		String wanted = value.trim().toLowerCase(Locale.ROOT);
		for (Rank rank : values()) if (rank.id.equals(wanted)) return rank;
		return SNOWBALL;
	}
}
