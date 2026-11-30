import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { gameSocket as socket } from "../../sockets/gameSocket.tsx";
import type { GameDataDto } from "shared";
import { notifications } from "@mantine/notifications";

export function useGameState(): { game: GameDataDto | null } {
  const [game, setGame] = useState<GameDataDto | null>(null);

  let navigate = useNavigate();

  useEffect(() => {
    const onConnect = async () => {
      try {
        const response = await socket.timeout(5000).emitWithAck("game:join");
        if (response?.ok && response.data) setGame(response.data);
        else {
          notifications.show({
            title: "No game",
            message: "You are not in a game.",
            color: "yellow",
          });
          navigate("/home");
          return;
        }
      } catch {
        notifications.show({
          title: "Server error",
          message: `Could not join the game. Please try again later.`,
          color: "red",
        });
        navigate("/home");
        return;
      }
    };

    const onDisconnect = (reason: string) => {
      if (reason === "io server disconnect") {
        navigate("/home");
      }
    };

    socket.on("connect", onConnect);
    socket.on("game:state", setGame);
    socket.on("disconnect", onDisconnect);

    if (socket.connected) void onConnect();
    else socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("game:state", setGame);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
    };
  }, [navigate]);

  return { game };
}
