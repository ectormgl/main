import "../styles/globals.css";
import "../styles/kanban.css";
import type { AppProps } from "next/app";

function Dashboard({ Component, pageProps }: AppProps) {
    return (
        <Component {...pageProps} />
    );
}

export default Dashboard;
