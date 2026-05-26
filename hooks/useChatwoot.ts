import { useState, useEffect } from "react";
import useSWR from "swr";
import { ChatwootPayload } from "../types";
import { camelizeKeys } from "humps";
import { fromEvent } from "rxjs";

const isDev = process.env.NODE_ENV === "development";

const useChatwoot = (): [boolean, ChatwootPayload, Error | undefined] => {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState<Error | undefined>();
    const [payload, setPayload] = useState<ChatwootPayload>({});

    const { data: devData, error: devError } = useSWR(
        isDev ? "/mocks/chatwoot.json" : null,
        (url: string) => fetch(url).then(r => r.json())
    );

    useEffect(() => {
        if (!isDev) return;
        if (devError) {
            setError(new Error("Unable to fetch development data"));
        } else if (devData) {
            setPayload(camelizeKeys(devData));
            setLoaded(true);
        }
    }, [devData, devError]);

    useEffect(() => {
        if (isDev) return;

        const subscription = fromEvent<MessageEvent>(window, "message")
            .subscribe((e) => {
                try {
                    const outer = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
                    console.log("[useChatwoot] message received — event:", outer?.event, "| data type:", typeof outer?.data, "| has data:", !!outer?.data);
                    if (!outer || !outer.data) return;
                    const inner = typeof outer.data === "string" ? JSON.parse(outer.data) : outer.data;
                    const keys = Object.keys(inner || {});
                    const convKeys = inner?.conversation ? Object.keys(inner.conversation) : [];
                    console.log("[useChatwoot] parsed inner keys:", keys);
                    console.log("[useChatwoot] conversation keys:", convKeys);
                    console.log("[useChatwoot] accountId candidates —",
                        "accountId:", inner?.conversation?.accountId,
                        "| accountID:", inner?.conversation?.accountID,
                        "| account_id:", inner?.conversation?.account_id,
                    );
                    setPayload(camelizeKeys(inner));
                    setLoaded(true);
                } catch (err) {
                    console.warn("[useChatwoot] failed to parse message:", err instanceof Error ? err.message : err);
                }
            });

        console.log("[useChatwoot] sending fetch-info to parent");
        window.parent.postMessage("chatwoot-dashboard-app:fetch-info", "*");

        return () => subscription.unsubscribe();
    }, []);

    return [loaded, payload, error];
};

export default useChatwoot;
