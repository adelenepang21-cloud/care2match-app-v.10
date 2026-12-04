const MessageNotifications = (() => {
  let channel = null;
  let activeClient = null;
  let activeUserId = null;

  async function updateBadge(client, userId) {
    const { count, error } = await client
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .is("read_at", null);

    if (error) {
      console.error(error);
      return;
    }

    const link = document.querySelector('.bottom-tab[href="messages.html"]');
    if (!link) return;

    let badge = link.querySelector(".nav-badge");

    if (!count) {
      badge?.remove();
      return;
    }

    if (!badge) {
      badge = document.createElement("span");
      badge.className = "nav-badge";
      link.appendChild(badge);
    }

    badge.textContent = count > 99 ? "99+" : String(count);
  }

  async function showNotification(client, message) {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return;
    }

    const { data: sender } = await client
      .from("profiles")
      .select("first_name, last_name")
      .eq("id", message.sender_id)
      .maybeSingle();

    const name =
      [sender?.first_name, sender?.last_name].filter(Boolean).join(" ") ||
      "Someone";

    const notification = new Notification(`New message from ${name}`, {
      body: message.body,
      tag: `conversation-${message.conversation_id}`
    });

    notification.onclick = function () {
      window.focus();
      window.location.href = `messages.html?conversation=${message.conversation_id}`;
      notification.close();
    };
  }

  function injectBadgeStyles() {
    if (document.getElementById("nav-badge-styles")) return;

    const style = document.createElement("style");
    style.id = "nav-badge-styles";
    style.textContent = `
      .bottom-tab { position: relative; }
      .nav-badge {
        position: absolute;
        top: 4px;
        right: 18px;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: #d92d20;
        color: #fff;
        font-size: 0.65rem;
        font-weight: 700;
        display: grid;
        place-items: center;
      }
    `;
    document.head.appendChild(style);
  }

  function start(
    client,
    userId,
    isViewingConversation = () => false,
    onChange = () => {}
  ) {
    if (channel && activeClient) {
      activeClient.removeChannel(channel);
      channel = null;
    }

    activeClient = client;
    activeUserId = userId;

    injectBadgeStyles();
    updateBadge(client, userId);

    channel = client
      .channel(`inbox:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${userId}`
        },
        function (payload) {
          const message = payload.new;

          updateBadge(client, userId);
          onChange();

          const alreadyLookingAtIt =
            !document.hidden && isViewingConversation(message.conversation_id);

          if (!alreadyLookingAtIt) {
            showNotification(client, message);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${userId}`
        },
        function () {
          updateBadge(client, userId);
          onChange();
        }
      )
      .subscribe();
  }

  async function requestPermission() {
    if (!("Notification" in window)) return "unsupported";
    return await Notification.requestPermission();
  }

  async function autoStart() {
    if (channel) return;

    const hasMessagesTab = document.querySelector(
      '.bottom-tab[href="messages.html"]'
    );
    if (!hasMessagesTab) return;

    if (window.location.pathname.endsWith("messages.html")) return;

    let client = null;

    if (typeof supabaseClient !== "undefined") {
      client = supabaseClient;
    } else if (window.supabase) {
      client = window.supabase.createClient(
        "https://qntxdkjaecdcuwnfvwmf.supabase.co",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFudHhka2phZWNkY3V3bmZ2d21mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyODU1MzYsImV4cCI6MjA5Njg2MTUzNn0.iVsuHtCcGtmHL9OA9POXC3mok2bkmuQIKLJBViYjTpE"
      );
    }

    if (!client) return;

    const {
      data: { user }
    } = await client.auth.getUser();

    if (!user || channel) return;

    start(client, user.id);
  }

  document.addEventListener("DOMContentLoaded", autoStart);

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && activeClient && activeUserId) {
      updateBadge(activeClient, activeUserId);
    }
  });

  return { start, updateBadge, requestPermission };
})();