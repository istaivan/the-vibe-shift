#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "VibePlayerPawn.generated.h"
class UCameraComponent;
class USpringArmComponent;
class UVibeBeltComponent;
UCLASS()
class VIBESHIFT_API AVibePlayerPawn : public APawn
{
	GENERATED_BODY()
public:
	AVibePlayerPawn();
	virtual void Tick(float DeltaTime) override;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<USpringArmComponent> SpringArm;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<UCameraComponent> Camera;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly) TObjectPtr<UVibeBeltComponent> Belt;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Vibe") float PaddleX = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Vibe") float PaddleHalfWidth = 120.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Vibe") float MoveSpeed = 600.f;
protected:
	virtual void SetupPlayerInputComponent(class UInputComponent* PlayerInputComponent) override;
	void MoveRight(float V);
	float MoveAxis = 0.f;
};
