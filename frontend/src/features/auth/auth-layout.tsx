
interface Props {
  children: React.ReactNode
}

export default function AuthLayout({ children }: Props) {
  return (
      <div className="flex flex-col [@media(min-width:1250px)]:flex-row w-full">
        {/* Left side: form section */}
        <div className="flex w-full flex-col px-6 py-6 sm:px-8 sm:py-8 [@media(min-width:1250px)]:w-[40%]">
          <img src="/images/logo-img.png" alt="Logo" className="w-[150px] sm:w-[200px]" />
          {children}
        </div>

        {/* Right side banner image */}
        <div
          className="w-full h-[40vh] sm:h-[60vh] md:h-[60vh] [@media(min-width:1250px)]:h-[100vh] [@media(min-width:1250px)]:w-[60%] bg-no-repeat bg-cover"
          style={{ backgroundImage: "url('/images/login-img.png')" }}
        ></div>
      </div>
  )
}
