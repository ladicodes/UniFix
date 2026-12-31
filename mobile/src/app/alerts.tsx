import { ChevronRight } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";
import { markRead, useDesk } from "@/lib/desk";
import { useNews } from "@/lib/news";
import { DO, things } from "@/lib/words";
import { Top } from "@/parts/top";
import { openNews } from "@/parts/wall";
import { C } from "@/theme";
import { Panel, Press, T, TextLink, Thing } from "@/ui";

/** What has happened. What needs you stands on a bench of its own; the rest is a log. */
export default function Alerts() {
  const news = useNews();
  const { read } = useDesk();
  const fresh = news.filter((n) => !read.includes(n.id));
  const old = news.filter((n) => read.includes(n.id));
  return (
    <View style={{ flex: 1 }}>
      <Top title={fresh.length ? `${things(fresh.length)} to look at` : "You’re all caught up"}>{fresh.length > 0 && <TextLink onPress={() => markRead(news.map((n) => n.id))}>Mark all read</TextLink>}</Top>
      <ScrollView contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 40 }}>
        {fresh.map((n, i) => (
          <Animated.View key={n.id} entering={FadeInDown.delay(i * 60).duration(320)} layout={LinearTransition}>
            <Press
              sink={0.985}
              accessibilityLabel={`${n.title}. ${n.text}`}
              onPress={() => {
                markRead([n.id]);
                openNews(n.href);
              }}
              style={{ minHeight: 178, borderRadius: 22, overflow: "hidden", backgroundColor: "#dde4f5" }}
            >
              <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 30, backgroundColor: C.wood, borderTopWidth: 4, borderTopColor: "#8f5c3f" }} />
              <View style={{ position: "absolute", right: 2, bottom: 0 }}>
                <Thing trade={n.trade} fixed={n.fixed} size={146} live />
              </View>
              <View style={{ width: "60%", padding: 16, paddingBottom: 44, gap: 3 }}>
                <T size={13} muted>
                  {n.when}
                </T>
                <T size={19}>{n.title}</T>
                <T size={13} muted>
                  {n.text}
                </T>
                <View style={{ alignSelf: "flex-start", marginTop: 8, paddingHorizontal: 15, paddingVertical: 8, borderRadius: 99, backgroundColor: C.btn }}>
                  <T size={14} medium color={C.white}>
                    {DO[n.id.split(":")[1]!] ?? "Open"}
                  </T>
                </View>
              </View>
            </Press>
          </Animated.View>
        ))}
        <Panel>
          <T size={19} accessibilityRole="header">
            Earlier
          </T>
          {old.length === 0 && (
            <T muted style={{ marginTop: 6 }}>
              Alerts you’ve read will be kept here.
            </T>
          )}
          {old.map((n) => (
            <Press key={n.id} sink={0.99} onPress={() => openNews(n.href)} style={{ flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 10 }}>
              <Thing trade={n.trade} fixed={n.fixed} size={44} />
              <View style={{ flex: 1 }}>
                <T medium>{n.title}</T>
                <T size={13} muted>
                  {n.text}
                </T>
              </View>
              <ChevronRight color={C.muted} size={17} />
            </Press>
          ))}
        </Panel>
      </ScrollView>
    </View>
  );
}
