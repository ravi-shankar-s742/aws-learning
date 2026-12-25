
import { DotLottieReact } from "@lottiefiles/dotlottie-react";

function SantaAnimation() {
  return (
    <div className="santa-animation">
      <DotLottieReact
        src="/animations/santa-claus.lottie"
        autoplay
        loop
      />
    </div>
  );
}

export default SantaAnimation;
