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
                    const { data } = JSON.parse(e.data);
                    setPayload(camelizeKeys(JSON.parse(data)));
                } catch {
                    setError(new Error("Unable to parse data"));
                } finally {
                    setLoaded(true);
                }
            });

        window.parent.postMessage("chatwoot-dashboard-app:fetch-info", "*");

        return () => subscription.unsubscribe();
    }, []);

    return [loaded, payload, error];
};

export default useChatwoot;
