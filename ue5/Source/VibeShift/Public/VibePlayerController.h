#pragma once
#include "CoreMinimal.h"
#include "GameFramework/PlayerController.h"
#include "VibePlayerController.generated.h"
UCLASS()
class VIBESHIFT_API AVibePlayerController : public APlayerController
{
	GENERATED_BODY()
public:
	AVibePlayerController();
	virtual void SetupInputComponent() override;
};
