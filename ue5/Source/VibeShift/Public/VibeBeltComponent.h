#pragma once
#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "VibeBeltComponent.generated.h"

/** Structure-of-arrays conveyor shard buffer — dual-path, Steam/Play scale. */
UCLASS(ClassGroup=(Vibe), meta=(BlueprintSpawnableComponent))
class VIBESHIFT_API UVibeBeltComponent : public UActorComponent
{
	GENERATED_BODY()
public:
	UVibeBeltComponent();

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Belt") int32 MaxShards = 64;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Belt") float BeltSpeed = 400.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Belt") float CatchZStart = -150.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Belt") float CatchZEnd = 120.f;

	UFUNCTION(BlueprintCallable, Category="Belt") int32 GetAliveCount() const { return AliveCount; }
	UFUNCTION(BlueprintCallable, Category="Belt") void ResetBelt();
	UFUNCTION(BlueprintCallable, Category="Belt") int32 SpawnShard(int32 TypeCode, int32 ModCode, float X);
	UFUNCTION(BlueprintCallable, Category="Belt") void TickBelt(float DeltaTime, float PaddleX, float CatchHalfWidth, int32& OutCaught, int32& OutMissed);
	UFUNCTION(BlueprintCallable, Category="Belt") void ApplyYugaSpeedMult(float Mult);

protected:
	virtual void BeginPlay() override;
	TArray<FVector> Pos;
	TArray<int32> TypeCode;
	TArray<int32> ModCode;
	TArray<uint8> Alive;
	int32 AliveCount = 0;
	float SpeedMult = 1.f;
};
