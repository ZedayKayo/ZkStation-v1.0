import "./index.css";
import { Composition } from "remotion";
// import { HelloWorld, myCompSchema } from "./HelloWorld";
// import { Logo, myCompSchema2 } from "./HelloWorld/Logo";
import { TemplateVideo } from "./TemplateVideo";
import { DynamicVideo } from "./DynamicVideo";
import { secondsToFrames } from "./utils/timelineUtils";

// Each <Composition> is an entry in the sidebar!

export const RemotionRoot: React.FC = () => {
  // Calculate duration for timeline-based videos
  // This is a placeholder - actual duration is calculated when timeline loads
  const defaultTimelineDuration = 120; // seconds - increased to handle longer videos
  const fps = 30;

  return (
    <>
      {/* NEW: Dynamic Video Renderer - Automatically selects template based on JSON */}
      <Composition
        id="DynamicVideo"
        component={DynamicVideo}
        durationInFrames={secondsToFrames(defaultTimelineDuration, fps)}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{
          timelineFile: "timeline/timeline.json",
        }}
      />

      {/* Original Template Video (legacy) */}
      <Composition
        id="TemplateVideo"
        component={TemplateVideo}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
      />

      {/* Example compositions - commented out as files don't exist
      <Composition
        id="HelloWorld"
        component={HelloWorld}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        schema={myCompSchema}
        defaultProps={{
          titleText: "Welcome to Remotion",
          titleColor: "#000000",
          logoColor1: "#91EAE4",
          logoColor2: "#86A8E7",
        }}
      />

      <Composition
        id="OnlyLogo"
        component={Logo}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        schema={myCompSchema2}
        defaultProps={{
          logoColor1: "#91dAE2" as const,
          logoColor2: "#86A8E7" as const,
        }}
      />
      */}
    </>
  );
};

