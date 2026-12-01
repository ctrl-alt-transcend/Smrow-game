import { Card, Stack, Text, Avatar, Box } from "@mantine/core";
import { FACTION_COLORS, type Faction, type PlayerPublicDto } from "shared";
import { getAvatarSrc } from "../../../components/utils/avatar";

const AVATAR_SIZE = 50;

type PlayerCardProps = {
  name: string;
  level: number;
  score: number;
  avatarURL: string | null;
  faction: Faction;
};

export function PlayerCard({
  name,
  level,
  score,
  avatarURL,
  faction,
}: PlayerCardProps) {
  return (
    <Card padding={0} withBorder orientation="horizontal">
      <Avatar src={getAvatarSrc(avatarURL)} radius={0} size={AVATAR_SIZE} />
      <Card.Section px="xs">
        <Stack gap={0} h={AVATAR_SIZE}>
          <Text fz="lg" fw="700" lh={1.1}>
            {name}
          </Text>
          <Text fz="xs" lh={1.1}>
            Level: {level}
          </Text>
          <Text fz="xs" lh={1.1}>
            Victory points: {score}
          </Text>
        </Stack>
      </Card.Section>

      <Box
        ml="auto"
        px="sm"
        style={{
          display: "flex",
          alignItems: "center",
        }}
      >
        <Box
          w={12}
          h={12}
          style={{
            borderRadius: "50%",
            backgroundColor: FACTION_COLORS[faction],
            flexShrink: 0,
          }}
        />
      </Box>
    </Card>
  );
}

export function PlayerPanel({ players }: { players: PlayerPublicDto[] }) {
  return (
    <Stack gap={1}>
      {players.map((player) => (
        <PlayerCard
          key={player.username}
          name={player.username}
          level={player.level}
          score={player.victoryPoints}
          avatarURL={player.avatarURL}
          faction={player.faction}
        />
      ))}
    </Stack>
  );
}
