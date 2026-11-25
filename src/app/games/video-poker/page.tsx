import VideoPoker from "../../../games/video-poker/video-poker";

export const metadata = { title: "Video Poker - Nickolas Tran" };

export default function VideoPokerPage() {
    return (
        <main className="min-h-screen">
            <VideoPoker />
        </main>
    );
}
