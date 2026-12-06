import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/notifications?page=1&limit=20&unread=true
export async function GET(request: Request) {
  const supabase = await createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get("unread") === "true";

    const rawPage = Number(searchParams.get("page"));
    const rawLimit = Number(searchParams.get("limit"));
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(100, Math.floor(rawLimit))
        : 20;

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let listQuery = supabase
      .from("notifications")
      .select("*", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (unreadOnly) {
      listQuery = listQuery.eq("is_read", false);
    }

    const unreadCountQuery = supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false);

    const [
      { data: notifications, count: totalCount, error: notificationsError },
      { count: unreadCount, error: unreadCountError },
    ] = await Promise.all([listQuery, unreadCountQuery]);

    if (notificationsError) {
      return NextResponse.json(
        { error: notificationsError.message },
        { status: 500 },
      );
    }

    if (unreadCountError) {
      return NextResponse.json(
        { error: unreadCountError.message },
        { status: 500 },
      );
    }

    const total = totalCount ?? 0;
    const pages = total === 0 ? 1 : Math.ceil(total / limit);

    return NextResponse.json(
      {
        data: notifications ?? [],
        unreadCount: unreadCount ?? 0,
        pagination: {
          page,
          limit,
          total,
          pages,
          hasMore: page < pages,
        },
      },
      { status: 200 },
    );
  } catch (err) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// PUT /api/notifications - Mark all notifications as read for current user
export async function PUT() {
  const supabase = await createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { error: updateError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
