const MessageNotifications = (() => {
  let channel = null;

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

  function start(
    client,
    userId,
    isViewingConversation = () => false,
    onChange = () => {}
  ) {
    if (channel) {
      client.removeChannel(channel);
      channel = null;
    }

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

  return { start, updateBadge, requestPermission };
})();