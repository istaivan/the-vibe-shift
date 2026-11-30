#include "VibePlayerPawn.h"
#include "VibeBeltComponent.h"
#include "VibeKernel.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "Components/InputComponent.h"
#include "GameFramework/FloatingPawnMovement.h"

AVibePlayerPawn::AVibePlayerPawn()
{
	PrimaryActorTick.bCanEverTick = true;
	USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	RootComponent = Root;
	SpringArm = CreateDefaultSubobject<USpringArmComponent>(TEXT("SpringArm"));
	SpringArm->SetupAttachment(RootComponent);
	SpringArm->TargetArmLength = 900.f;
	SpringArm->SetRelativeRotation(FRotator(-35.f, 0.f, 0.f));
	Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
	Camera->SetupAttachment(SpringArm);
	Belt = CreateDefaultSubobject<UVibeBeltComponent>(TEXT("Belt"));
	CreateDefaultSubobject<UFloatingPawnMovement>(TEXT("Movement"));
}

void AVibePlayerPawn::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
	PaddleX = FMath::Clamp(PaddleX + MoveAxis * MoveSpeed * DeltaTime, -500.f, 500.f);
	if (Belt)
	{
		const unsigned yuga = vibe_yuga_index(1); // authoring: bind GameState wave later
		Belt->ApplyYugaSpeedMult((float)vibe_yuga_belt_mult_x100(yuga) / 100.f);
		int32 Caught = 0, Missed = 0;
		Belt->TickBelt(DeltaTime, PaddleX, PaddleHalfWidth, Caught, Missed);
	}
}

void AVibePlayerPawn::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	Super::SetupPlayerInputComponent(PlayerInputComponent);
	PlayerInputComponent->BindAxis("MoveRight", this, &AVibePlayerPawn::MoveRight);
}

void AVibePlayerPawn::MoveRight(float V) { MoveAxis = V; }
