
interface Props {
  children: React.ReactNode
}

export default function AuthLayout({ children }: Props) {
  return (
   <div className='flex flex-col lg:flex-col xl:flex-row w-full'>
      {/* Left side: form section */}
      <div className='flex w-full flex-col px-6 py-6 sm:px-8 sm:py-8 lg:w-full xl:w-[40%]'>
        <img src="/src/assets/authimage/logo-img.png" alt="Logo" className="w-[150px] sm:w-[200px]" />
        {children}
      </div>

      {/* Right side banner image */}
      <div
        className="w-full h-95 sm:h-80 md:h-190 lg:h-230 xl:h-screen xl:w-[60%] bg-no-repeat bg-cover bg-center"
        style={{ backgroundImage: "url('/src/assets/authimage/login-img.png')" }}
      ></div>
    </div>
  )
}
