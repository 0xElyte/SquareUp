import Image from "next/image";

interface ButtonProps {
  text: string;
  icon?: string;
  onClick: () => void;
}

export default function Button({ text, icon, onClick }: ButtonProps) {
  return (
    <button
      style={{
        opacity: 0,
        animation: "fade-in 0.5s ease forwards",
        animationDelay: "0.3s",
        cursor: "pointer",
      }}

      onClick={() => onClick()}
    >
      <div
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "start",
        }}
      >
        <Image
          src="/components/button_ui_left.png"
          alt=""
          width={102}
          height={316}
          priority
          style={{ height: "200px", width: "auto" }}
        />
        <div style={{ position: "relative", height: "200px", width: "150px" }}>
          <Image
            src="/components/button_ui_center.png"
            alt=""
            width={450}
            height={316}
            priority
            style={{ height: "200px", width: "100%" }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              margin: 0,
              paddingLeft: icon ? "0.5rem" : 0,
            }}
          >
            {icon && (
              <Image
                src={icon}
                alt=""
                width={128}
                height={128}
                style={{ objectFit: "fill", width: "40px", flexShrink: 0 }}
              />
            )}
            <p
              style={{
                fontSize: "1.5rem",
                color: "white",
                fontWeight: "normal",
                letterSpacing: "0.04em",
                margin: 0,
                flex: 1,
                textAlign: "center",
              }}
            >
              {text}
            </p>
          </div>
        </div>
        <Image
          src="/components/button_ui_right.png"
          alt=""
          width={111}
          height={316}
          priority
          style={{ height: "200px", width: "auto" }}
        />
      </div>
    </button>
  );
}
